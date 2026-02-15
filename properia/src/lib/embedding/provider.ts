import { sha256 } from "@/lib/hash";

export type EmbeddingProvider = {
  model: string;
  dimension: number;
  embed: (text: string) => Promise<number[]>;
};

const mulberry32 = (seed: number) => {
  let t = seed;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), t | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
};

const seedFromText = (text: string) => {
  const hex = sha256(text).slice(0, 8);
  return Number.parseInt(hex, 16) || 1;
};

export class LocalStubEmbeddingProvider implements EmbeddingProvider {
  model = "local-stub-v1";
  dimension: number;

  constructor(dimension = 768) {
    this.dimension = dimension;
  }

  async embed(text: string) {
    const seed = seedFromText(text);
    const rnd = mulberry32(seed);
    const vector = Array.from({ length: this.dimension }, () => rnd() * 2 - 1);
    return vector;
  }
}

export class OllamaEmbeddingProvider implements EmbeddingProvider {
  model: string;
  dimension: number;
  private readonly baseUrl: string;

  constructor({
    model,
    dimension = 768,
    baseUrl = "http://localhost:11434",
  }: {
    model: string;
    dimension?: number;
    baseUrl?: string;
  }) {
    this.model = model;
    this.dimension = dimension;
    this.baseUrl = baseUrl.replace(/\/+$/, "");
  }

  async embed(text: string) {
    const response = await fetch(`${this.baseUrl}/api/embeddings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: this.model, prompt: text }),
    });
    if (!response.ok) {
      const message = await response.text();
      throw new Error(message || "ollama_embedding_failed");
    }
    const data = (await response.json()) as { embedding?: number[] };
    const embedding = Array.isArray(data?.embedding) ? data.embedding : null;
    if (!embedding) {
      throw new Error("ollama_embedding_missing");
    }
    if (this.dimension && embedding.length !== this.dimension) {
      throw new Error("ollama_embedding_dimension_mismatch");
    }
    return embedding;
  }
}
