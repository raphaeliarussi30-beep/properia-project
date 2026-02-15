CREATE TABLE IF NOT EXISTS "ListingFingerprint" (
  "listingId" TEXT PRIMARY KEY REFERENCES "Listing"("id") ON DELETE CASCADE,
  "contentHash" TEXT NOT NULL,
  "imageHash" TEXT NOT NULL,
  "canonicalJson" JSONB NOT NULL,
  "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "ListingFingerprint_contentHash_idx"
  ON "ListingFingerprint" ("contentHash");

CREATE INDEX IF NOT EXISTS "ListingFingerprint_imageHash_idx"
  ON "ListingFingerprint" ("imageHash");

ALTER TABLE "ListingEmbedding"
  ADD COLUMN IF NOT EXISTS "model" TEXT NOT NULL DEFAULT 'local-stub-v1';

ALTER TABLE "ListingEmbedding"
  ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMP NOT NULL DEFAULT NOW();
