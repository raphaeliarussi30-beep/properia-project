import type { GptSignalsV1 } from "@/lib/listings/enrichment";

type AnalyzeImagesInput = {
  images: string[];
  title?: string;
  description?: string;
};

export async function analyzeImagesWithGPT5Nano(
  input: AnalyzeImagesInput
): Promise<GptSignalsV1> {
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const response = await fetch(`${appUrl}/api/image-signals`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ images: input.images }),
  });
  if (!response.ok) {
    const error = await response.text();
    throw new Error(error || "image_signals_failed");
  }
  return (await response.json()) as GptSignalsV1;
}
