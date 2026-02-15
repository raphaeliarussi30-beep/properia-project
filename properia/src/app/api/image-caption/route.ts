import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";

type CaptionResponse = {
  features?: string[];
  confianca?: "alta" | "media" | "baixa";
  resumo_pt?: string;
  short_description?: string;
  title_suggestions?: string[];
  semantic_keywords?: string[];
  semantic_preferences?: string[];
};

const OPENAI_URL = "https://api.openai.com/v1/responses";
const OPENAI_MODEL = process.env.OPENAI_IMAGE_MODEL ?? "gpt-5-nano";

const ALLOWED_FEATURES = [
  "Muita luz natural",
  "Iluminação natural moderada",
  "Estilo moderno",
  "Estilo clássico",
  "Open space",
  "Cozinha moderna",
  "Cozinha equipada",
  "Piso em madeira",
  "Piso cerâmico",
  "Varanda",
  "Terraço",
  "Jardim",
  "Logradouro",
  "Vista cidade",
  "Vista mar",
  "Vista para zonas verdes",
  "Planta compacta",
  "Planta funcional",
  "Bem conservado",
];

const buildPrompt = () => {
  const allowed = ALLOWED_FEATURES.join(", ");
  return [
    "És um especialista em imóveis em Portugal.",
    "Analisa apenas o que está visível na imagem.",
    "Gera sugestões curtas e objetivas para um anúncio.",
    "Nunca uses termos negativos ou inventes informação.",
    `Usa apenas features da lista: ${allowed}.`,
    "Título: máximo 70 caracteres.",
    "Descrição: muito breve (1-2 frases).",
    "Sugere keywords e preferências para busca semântica.",
  ].join(" ");
};

const toDataUrl = (base64: string, contentType: string) =>
  `data:${contentType};base64,${base64}`;

const fetchImageDataUrl = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Nao foi possivel carregar a imagem.");
  }
  const contentType = response.headers.get("content-type") ?? "image/jpeg";
  const buffer = Buffer.from(await response.arrayBuffer()).toString("base64");
  return toDataUrl(buffer, contentType);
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

const runOpenAICaption = async (imageUrl: string): Promise<CaptionResponse> => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY nao configurada.");
  }

  const imageDataUrl = await fetchImageDataUrl(imageUrl);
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
          content: [
            { type: "input_text", text: buildPrompt() },
            { type: "input_image", image_url: imageDataUrl },
          ],
        },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "real_estate_image_insights",
          schema: {
            type: "object",
            additionalProperties: false,
            properties: {
              features: { type: "array", items: { type: "string" } },
              confianca: {
                type: "string",
                enum: ["alta", "media", "baixa"],
              },
              resumo_pt: { type: "string" },
              short_description: { type: "string" },
              title_suggestions: {
                type: "array",
                items: { type: "string" },
                minItems: 1,
                maxItems: 3,
              },
              semantic_keywords: { type: "array", items: { type: "string" } },
              semantic_preferences: { type: "array", items: { type: "string" } },
            },
            required: [
              "features",
              "confianca",
              "resumo_pt",
              "short_description",
              "title_suggestions",
              "semantic_keywords",
              "semantic_preferences",
            ],
          },
          strict: true,
        },
      },
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(error || "caption failed");
  }
  const data = await response.json();
  const outputText = extractResponseText(data);
  if (!outputText) {
    throw new Error("empty caption");
  }
  const parsed = JSON.parse(outputText) as CaptionResponse;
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

  const body = (await request.json()) as { url?: string };
  const url = body?.url?.trim();
  if (!url) {
    return new Response(JSON.stringify({ error: "Url invalida." }), {
      status: 400,
    });
  }

  try {
    const parsed = new URL(url);
    if (!["http:", "https:"].includes(parsed.protocol)) {
      return new Response(JSON.stringify({ error: "Url invalida." }), {
        status: 400,
      });
    }
  } catch {
    return new Response(JSON.stringify({ error: "Url invalida." }), {
      status: 400,
    });
  }

  try {
    const result = await runOpenAICaption(url);
    const resumo = result.resumo_pt ?? "";
    return Response.json({
      features: Array.isArray(result.features) ? result.features : [],
      confianca: result.confianca ?? "baixa",
      resumo_pt: resumo,
      caption: resumo,
      short_description: result.short_description ?? "",
      title_suggestions: Array.isArray(result.title_suggestions)
        ? result.title_suggestions
        : [],
      semantic_keywords: Array.isArray(result.semantic_keywords)
        ? result.semantic_keywords
        : [],
      semantic_preferences: Array.isArray(result.semantic_preferences)
        ? result.semantic_preferences
        : [],
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erro ao gerar descricao.";
    return new Response(JSON.stringify({ error: message }), { status: 500 });
  }
}
