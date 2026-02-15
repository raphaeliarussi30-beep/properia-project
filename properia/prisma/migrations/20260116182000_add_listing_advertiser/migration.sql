ALTER TABLE "Listing" ADD COLUMN "advertiserId" TEXT;
ALTER TABLE "Listing"
  ADD CONSTRAINT "Listing_advertiserId_fkey"
  FOREIGN KEY ("advertiserId") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
