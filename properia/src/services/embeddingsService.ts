import { prisma } from "@/lib/prisma";
import {
  LocalStubEmbeddingProvider,
  OllamaEmbeddingProvider,
} from "@/lib/embedding/provider";

export async function generateEmbedding(input: string) {
  const ollamaModel = process.env.OLLAMA_EMBED_MODEL || process.env.OLLAMA_CHAT_MODEL;
  const ollamaUrl = process.env.OLLAMA_URL;
  const dimension = Number(process.env.OLLAMA_EMBED_DIMENSION ?? 768);
  if (ollamaModel) {
    const provider = new OllamaEmbeddingProvider({
      model: ollamaModel,
      baseUrl: ollamaUrl,
      dimension: Number.isFinite(dimension) ? dimension : 768,
    });
    return provider.embed(input);
  }
  const provider = new LocalStubEmbeddingProvider();
  return provider.embed(input);
}

export function buildListingEmbeddingText(input: {
  title?: string;
  location?: string;
  address?: string;
  price?: number;
  condoFee?: number | null;
  imi?: number | null;
  description?: string;
  aiEmbeddingText?: string;
  tags?: string[];
  features?: string[];
  rooms?: number;
  baths?: number;
  area?: number;
  floor?: number | null;
  yearBuilt?: number | null;
  offerType?: string;
  propertyType?: string | null;
  energy?: string | null;
}) {
  return (input.aiEmbeddingText ?? "").trim();
}

export async function upsertListingEmbedding(
  listingId: string,
  embedding: number[],
  model = "local-stub-v1"
) {
  const vectorLiteral = `[${embedding.join(",")}]`;
  await prisma.$executeRawUnsafe(
    `
    INSERT INTO "ListingEmbedding" ("listingId", "embedding", "model", "createdAt", "updatedAt")
    VALUES ($1, $2::vector, $3, NOW(), NOW())
    ON CONFLICT ("listingId")
    DO UPDATE SET "embedding" = EXCLUDED."embedding",
                  "model" = EXCLUDED."model",
                  "updatedAt" = NOW()
  `,
    listingId,
    vectorLiteral,
    model
  );
}

export async function generateAndUpsertListingEmbedding(input: {
  listingId: string;
  aiEmbeddingText: string;
}) {
  const embedding = await generateEmbedding(input.aiEmbeddingText);
  const model = process.env.OLLAMA_EMBED_MODEL || process.env.OLLAMA_CHAT_MODEL || "local-stub-v1";
  await upsertListingEmbedding(input.listingId, embedding, model);
}

export async function searchListingIdsByEmbedding(
  embedding: number[],
  limit = 50
) {
  const vectorLiteral = `[${embedding.join(",")}]`;
  const rows = await prisma.$queryRawUnsafe<
    Array<{ listingId: string }>
  >(
    `
    SELECT "listingId"
    FROM "ListingEmbedding"
    ORDER BY "embedding" <=> $1::vector
    LIMIT $2
  `,
    vectorLiteral,
    limit
  );
  return rows.map((row) => row.listingId);
}

export async function searchListingsByEmbeddingWithScore(
  embedding: number[],
  limit = 50
) {
  const vectorLiteral = `[${embedding.join(",")}]`;
  const rows = await prisma.$queryRawUnsafe<
    Array<{ listingId: string; score: number }>
  >(
    `
    SELECT "listingId",
           (1 - ("embedding" <=> $1::vector)) AS score
    FROM "ListingEmbedding"
    ORDER BY "embedding" <=> $1::vector
    LIMIT $2
  `,
    vectorLiteral,
    limit
  );
  return rows.map((row) => ({
    listingId: row.listingId,
    score: Math.max(0, Math.min(1, row.score)),
  }));
}
