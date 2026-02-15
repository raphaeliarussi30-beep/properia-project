ALTER TABLE "Listing"
  ADD COLUMN "floor" INTEGER,
  ADD COLUMN "offerType" TEXT NOT NULL DEFAULT 'Oferta privada',
  ADD COLUMN "featured" BOOLEAN NOT NULL DEFAULT false;
