require("dotenv/config");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_EMBED_MODEL || "nomic-embed-text";

const buildListingEmbeddingText = (listing) => {
  const parts = [
    listing.title,
    listing.location,
    listing.address,
    listing.description,
    listing.offerType,
    Array.isArray(listing.tags) ? listing.tags.join(" ") : "",
    Array.isArray(listing.features) ? listing.features.join(" ") : "",
    listing.rooms ? `${listing.rooms} quartos` : "",
    listing.baths ? `${listing.baths} wc` : "",
    listing.area ? `${listing.area} m2` : "",
  ];
  return parts.filter(Boolean).join(". ");
};

async function generateEmbedding(text) {
  const response = await fetch(`${OLLAMA_URL}/api/embeddings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: OLLAMA_MODEL, prompt: text }),
  });
  if (!response.ok) {
    throw new Error("Failed to generate embedding");
  }
  const data = await response.json();
  return data.embedding;
}

async function main() {
  const listings = await prisma.listing.findMany({
    select: {
      id: true,
      title: true,
      location: true,
      address: true,
      description: true,
      offerType: true,
      tags: true,
      features: true,
      rooms: true,
      baths: true,
      area: true,
    },
  });

  for (const listing of listings) {
    const text = buildListingEmbeddingText(listing);
    if (!text) continue;
    const embedding = await generateEmbedding(text);
    const vectorLiteral = `[${embedding.join(",")}]`;
    await prisma.$executeRawUnsafe(
      `
      INSERT INTO "ListingEmbedding" ("listingId", "embedding", "updatedAt")
      VALUES ($1, $2::vector, NOW())
      ON CONFLICT ("listingId")
      DO UPDATE SET "embedding" = EXCLUDED."embedding", "updatedAt" = NOW()
    `,
      listing.id,
      vectorLiteral
    );
    console.log(`Embedded ${listing.id}`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
