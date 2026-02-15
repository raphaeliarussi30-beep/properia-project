CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS "ListingEmbedding" (
  "listingId" TEXT PRIMARY KEY REFERENCES "Listing"("id") ON DELETE CASCADE,
  "embedding" VECTOR(768) NOT NULL,
  "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "ListingEmbedding_embedding_idx"
  ON "ListingEmbedding"
  USING ivfflat ("embedding" vector_cosine_ops);
