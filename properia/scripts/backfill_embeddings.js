const { PrismaClient } = require("@prisma/client");
const OLLAMA_URL = process.env.OLLAMA_URL ?? "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_EMBED_MODEL ?? "nomic-embed-text";

const buildListingEmbeddingText = (input) => {
  const parts = [
    input.title,
    input.location,
    input.address,
    input.description,
    input.aiEmbeddingText,
    input.offerType,
    input.tags?.join(" "),
    input.features?.join(" "),
    input.rooms ? `${input.rooms} quartos` : undefined,
    input.baths ? `${input.baths} wc` : undefined,
    input.area ? `${input.area} m2` : undefined,
  ];
  return parts.filter(Boolean).join(". ");
};

const generateEmbedding = async (input) => {
  const response = await fetch(`${OLLAMA_URL}/api/embeddings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: OLLAMA_MODEL, prompt: input }),
  });
  if (!response.ok) {
    const error = await response.text();
    throw new Error(error || "Failed to generate embedding");
  }
  const data = await response.json();
  return data.embedding;
};

const upsertListingEmbedding = async (listingId, embedding) => {
  const vectorLiteral = `[${embedding.join(",")}]`;
  await prisma.$executeRawUnsafe(
    `
    INSERT INTO "ListingEmbedding" ("listingId", "embedding", "updatedAt")
    VALUES ($1, $2::vector, NOW())
    ON CONFLICT ("listingId")
    DO UPDATE SET "embedding" = EXCLUDED."embedding", "updatedAt" = NOW()
  `,
    listingId,
    vectorLiteral
  );
};

const prisma = new PrismaClient();

const BATCH_SIZE = 50;

async function backfill() {
  let skip = 0;
  let total = 0;
  while (true) {
    const listings = await prisma.listing.findMany({
      skip,
      take: BATCH_SIZE,
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        title: true,
        location: true,
        address: true,
        description: true,
        aiEmbeddingText: true,
        tags: true,
        features: true,
        rooms: true,
        baths: true,
        area: true,
        offerType: true,
      },
    });
    if (!listings.length) break;

    for (const listing of listings) {
      try {
        const text = buildListingEmbeddingText(listing);
        const embedding = await generateEmbedding(text);
        await upsertListingEmbedding(listing.id, embedding);
        total += 1;
      } catch (error) {
        console.error("[embedding] failed", listing.id, error);
      }
    }

    skip += listings.length;
  }

  console.log(`Backfill embeddings concluido. ${total} listings atualizados.`);
}

backfill()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
