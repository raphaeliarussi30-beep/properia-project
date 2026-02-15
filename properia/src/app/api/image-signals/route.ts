const OPENAI_URL = "https://api.openai.com/v1/responses";
const OPENAI_MODEL = "gpt-5-nano";

const PROMPT = `Analyze the provided real estate images.
Return ONLY a JSON object. No text, no explanations.
All values are probabilities from 0.0 to 1.0. If unsure, use low values.
Schema (v=1):
r  = renovated / refurbished condition
nr = needs renovation
m  = modern style / finishes
b  = bright (good natural light)
k  = fitted or planned kitchen
ba = balcony likely
os = open/open-space layout
iq = image quality
c  = overall confidence
Output keys:
v=1, r,nr,m,b,k,ba,os,iq,c

The returned JSON format:
{ v:1, r:number, nr:number, m:number, b:number, k:number, ba:number, os:number, iq:number, c:number }`;

type SignalsResponse = {
  v: 1;
  r: number;
  nr: number;
  m: number;
  b: number;
  k: number;
  ba: number;
  os: number;
  iq: number;
  c: number;
};

const toDataUrl = (base64: string, contentType: string) =>
  `data:${contentType};base64,${base64}`;

const fetchImageDataUrl = async (url: string) => {
  if (url.startsWith("data:")) return url;
  const parsed = new URL(url);
  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("invalid_image_url");
  }
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("image_fetch_failed");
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

const runOpenAISignals = async (imageUrls: string[]): Promise<SignalsResponse> => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY_not_configured");
  }

  const images = await Promise.all(imageUrls.map(fetchImageDataUrl));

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
            { type: "input_text", text: PROMPT },
            ...images.map((imageUrl) => ({
              type: "input_image",
              image_url: imageUrl,
            })),
          ],
        },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "real_estate_image_signals",
          schema: {
            type: "object",
            additionalProperties: false,
            properties: {
              v: { type: "integer", enum: [1] },
              r: { type: "number" },
              nr: { type: "number" },
              m: { type: "number" },
              b: { type: "number" },
              k: { type: "number" },
              ba: { type: "number" },
              os: { type: "number" },
              iq: { type: "number" },
              c: { type: "number" },
            },
            required: ["v", "r", "nr", "m", "b", "k", "ba", "os", "iq", "c"],
          },
          strict: true,
        },
      },
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(error || "signals_failed");
  }
  const data = await response.json();
  const outputText = extractResponseText(data);
  if (!outputText) {
    throw new Error("empty_signals");
  }
  return JSON.parse(outputText) as SignalsResponse;
};

export async function POST(request: Request) {
  const body = (await request.json()) as { images?: string[] };
  const images = Array.isArray(body?.images) ? body.images.filter(Boolean) : [];
  if (!images.length) {
    return new Response(JSON.stringify({ error: "Images required." }), {
      status: 400,
    });
  }

  try {
    const result = await runOpenAISignals(images);
    return Response.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erro ao gerar sinais.";
    return new Response(JSON.stringify({ error: message }), { status: 500 });
  }
}
