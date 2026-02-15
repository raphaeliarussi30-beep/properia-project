-- Add slug field to listings (nullable) and unique index
ALTER TABLE "Listing" ADD COLUMN "slug" TEXT;
CREATE UNIQUE INDEX "Listing_slug_key" ON "Listing"("slug");
