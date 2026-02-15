import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";

const OLLAMA_URL = process.env.OLLAMA_URL ?? "http://localhost:11434";
const OLLAMA_CHAT_MODEL = process.env.OLLAMA_CHAT_MODEL ?? "qwen2.5:7b-instruct";
const LOGSTASH_URL = process.env.LOGSTASH_URL;
const PROMPT_EVENT_TIMEOUT_MS = 1200;
const MAX_PROMPT_LENGTH = 4000;

type SuggestionResponse = {
  suggestions: string[];
};

const normalizeText = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const extractTerms = (prompt: string) => {
  const normalized = normalizeText(prompt);
  return normalized.split(/[^a-z0-9]+/).filter((term) => term.length >= 2);
};

const getClientIp = (request: Request) => {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }
  return request.headers.get("x-real-ip");
};

async function logPromptEvent(params: {
  request: Request;
  prompt: string;
  userId?: string | null;
  success: boolean;
  suggestionsCount: number;
}) {
  if (!LOGSTASH_URL) return;

  const prompt = params.prompt.slice(0, MAX_PROMPT_LENGTH);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), PROMPT_EVENT_TIMEOUT_MS);

  try {
    await fetch(LOGSTASH_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        event_type: "user_prompt",
        scope: "suggestions_prompt",
        createdAt: new Date().toISOString(),
        requestPath: "/api/suggestions",
        model: OLLAMA_CHAT_MODEL,
        prompt,
        promptLength: prompt.length,
        suggestionsCount: params.suggestionsCount,
        success: params.success,
        userId: params.userId ?? null,
        userAgent: params.request.headers.get("user-agent"),
        clientIp: getClientIp(params.request),
      }),
    });
  } catch {
    // ignore logging failures
  } finally {
    clearTimeout(timeout);
  }
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  const body = (await request.json().catch(() => null)) as {
    prompt?: string;
  } | null;
  const prompt = body?.prompt?.trim();
  if (!prompt) {
    return NextResponse.json({ suggestions: [] } satisfies SuggestionResponse);
  }

  const system = [
    "Você gera sugestões curtas para melhorar uma busca de imóveis.",
    "Nunca repita cidade, tipologia, quartos (T0/T1/T2...), ou termos já no prompt.",
    "Sugira apenas complementos úteis (ex: preço, varanda, metro, elevador).",
    "Responda apenas com um JSON: {\"suggestions\":[...]} com 3 a 5 itens.",
  ].join(" ");

  try {
    const response = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: OLLAMA_CHAT_MODEL,
        messages: [
          { role: "system", content: system },
          { role: "user", content: `Prompt do usuário: "${prompt}"` },
        ],
        stream: false,
        format: "json",
      }),
    });

    if (!response.ok) {
      await logPromptEvent({
        request,
        prompt,
        userId: session?.user?.id,
        success: false,
        suggestionsCount: 0,
      });
      return NextResponse.json({ suggestions: [] } satisfies SuggestionResponse);
    }

    const data = (await response.json()) as {
      message?: { content?: string };
      response?: string;
    };
    const raw = data.message?.content ?? data.response ?? "{}";
    let parsed: SuggestionResponse | null = null;
    try {
      parsed = JSON.parse(raw) as SuggestionResponse;
    } catch {
      parsed = null;
    }
    const suggestions = Array.isArray(parsed?.suggestions)
      ? parsed!.suggestions
      : [];

    const promptTerms = new Set(extractTerms(prompt));
    const cleaned = suggestions
      .map((item) => String(item).trim())
      .filter(Boolean)
      .filter((item, index, all) => all.indexOf(item) === index)
      .filter((item) => {
        const itemTerms = extractTerms(item);
        return !itemTerms.some((term) => promptTerms.has(term));
      })
      .slice(0, 5);

    await logPromptEvent({
      request,
      prompt,
      userId: session?.user?.id,
      success: true,
      suggestionsCount: cleaned.length,
    });

    return NextResponse.json({ suggestions: cleaned } satisfies SuggestionResponse);
  } catch {
    await logPromptEvent({
      request,
      prompt,
      userId: session?.user?.id,
      success: false,
      suggestionsCount: 0,
    });
    return NextResponse.json({ suggestions: [] } satisfies SuggestionResponse);
  }
}
