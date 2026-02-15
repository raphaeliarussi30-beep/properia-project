-- Add missing sections payload for aiEmbeddingText
ALTER TABLE "Listing" ADD COLUMN "aiEmbeddingMissing" JSONB;
