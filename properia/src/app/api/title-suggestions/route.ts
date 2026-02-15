import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";

type TitleSuggestionsResponse = {
  titles: string[];
};

const OPENAI_URL = "https://api.openai.com/v1/responses";
const OPENAI_MODEL =
  process.env.OPENAI_TEXT_MODEL ??
  process.env.OPENAI_IMAGE_MODEL ??
  "gpt-5-nano";

const normalizeTitle = (value: string, max = 70) => {
  const normalized = value.replace(/\s+/g, " ").trim();
  if (normalized.length <= max) return normalized;
  return normalized.slice(0, Math.max(0, max)).trim();
};

const buildPrompt = (items: string[]) => {
  const list = items.map((item) => `- ${item}`).join("\n");
  return [
    "Es um especialista em anuncios imobiliarios em Portugal.",
    "Usa apenas as informacoes fornecidas e nao inventes detalhes.",
    "Gera exatamente 5 titulos de anuncio, em portugues, curtos e objetivos.",
    "Cada titulo deve ter no maximo 70 caracteres.",
    "Nao repitas titulos e nao uses aspas.",
    "Responde apenas com um JSON: {\"titles\":[...]}.",
    "Informacoes extraidas das imagens:",
    list,
  ].join("\n");
};

const extractResponseText = (data: any) => {
  const outputItems = Array.isArray(data?.output) ? data.output : [];
  for (const item of outputItems) {
    const contents = Array.isArray(item?.content) ? item.content : [];
    for (const content of contents) {
      if (content?.type === "output_text" && typeof content.text === "string") {
        return content.text;
      }
      if (typeof content?.text === "string") {
        return content.text;
      }
    }
  }
  return typeof data?.output_text === "string" ? data.output_text : "";
};

const runOpenAITitleSuggestions = async (
  items: string[]
): Promise<TitleSuggestionsResponse> => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY nao configurada.");
  }

  const response = await fetch(OPENAI_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      input: [
        {
          role: "user",
          content: [{ type: "input_text", text: buildPrompt(items) }],
        },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "listing_title_suggestions",
          schema: {
            type: "object",
            additionalProperties: false,
            properties: {
              titles: {
                type: "array",
                items: { type: "string", maxLength: 70 },
                minItems: 5,
                maxItems: 5,
              },
            },
            required: ["titles"],
          },
          strict: true,
        },
      },
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(error || "title suggestions failed");
  }
  const data = await response.json();
  const outputText = extractResponseText(data);
  if (!outputText) {
    throw new Error("empty response");
  }
  const parsed = JSON.parse(outputText) as TitleSuggestionsResponse;
  if (!parsed || typeof parsed !== "object") {
    throw new Error("parse error");
  }
  return parsed;
};

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const body = (await request.json().catch(() => null)) as {
    items?: string[];
  } | null;
  const items = Array.isArray(body?.items)
    ? body!.items.map((item) => String(item ?? "").trim()).filter(Boolean)
    : [];

  if (!items.length) {
    return Response.json({ titles: [] } satisfies TitleSuggestionsResponse);
  }

  try {
    const result = await runOpenAITitleSuggestions(items);
    const titles = Array.isArray(result.titles) ? result.titles : [];
    const cleaned = Array.from(
      new Set(titles.map((item) => normalizeTitle(String(item ?? ""))))
    )
      .filter(Boolean)
      .slice(0, 5);

    return Response.json({ titles: cleaned } satisfies TitleSuggestionsResponse);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Erro ao gerar titulos sugeridos.";
    return new Response(JSON.stringify({ error: message }), { status: 500 });
  }
}
