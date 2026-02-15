/*
  Warnings:

  - Made the column `availabilityStart` on table `User` required. This step will fail if there are existing NULL values in that column.
  - Made the column `availabilityEnd` on table `User` required. This step will fail if there are existing NULL values in that column.
  - Made the column `availabilityDuration` on table `User` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "ListingEmbedding" DROP CONSTRAINT "ListingEmbedding_listingId_fkey";

-- DropForeignKey
ALTER TABLE "ListingFingerprint" DROP CONSTRAINT "ListingFingerprint_listingId_fkey";

-- DropForeignKey
ALTER TABLE "ListingPoiSummary" DROP CONSTRAINT "ListingPoiSummary_listingId_fkey";

-- DropForeignKey
ALTER TABLE "ListingSignals" DROP CONSTRAINT "ListingSignals_listingId_fkey";

-- DropIndex
DROP INDEX "ListingEmbedding_embedding_idx";

-- AlterTable
ALTER TABLE "Listing" ADD COLUMN     "aiEmbeddingText" TEXT,
ALTER COLUMN "enrichmentUpdatedAt" SET DATA TYPE TIMESTAMP(3);

-- AlterTable
ALTER TABLE "ListingEmbedding" ALTER COLUMN "updatedAt" DROP DEFAULT,
ALTER COLUMN "updatedAt" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "model" DROP DEFAULT,
ALTER COLUMN "createdAt" SET DATA TYPE TIMESTAMP(3);

-- AlterTable
ALTER TABLE "ListingFingerprint" ALTER COLUMN "updatedAt" DROP DEFAULT,
ALTER COLUMN "updatedAt" SET DATA TYPE TIMESTAMP(3);

-- AlterTable
ALTER TABLE "ListingPoiSummary" ALTER COLUMN "updatedAt" DROP DEFAULT,
ALTER COLUMN "updatedAt" SET DATA TYPE TIMESTAMP(3);

-- AlterTable
ALTER TABLE "ListingSignals" ALTER COLUMN "updatedAt" DROP DEFAULT,
ALTER COLUMN "updatedAt" SET DATA TYPE TIMESTAMP(3);

-- AlterTable
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "availabilityStart" TEXT,
ADD COLUMN IF NOT EXISTS "availabilityEnd" TEXT,
ADD COLUMN IF NOT EXISTS "availabilityDuration" INTEGER;

-- AlterTable
ALTER TABLE "User" ALTER COLUMN "availabilityStart" SET NOT NULL,
ALTER COLUMN "availabilityStart" SET DEFAULT '09:00',
ALTER COLUMN "availabilityStart" SET DATA TYPE TEXT,
ALTER COLUMN "availabilityEnd" SET NOT NULL,
ALTER COLUMN "availabilityEnd" SET DEFAULT '19:00',
ALTER COLUMN "availabilityEnd" SET DATA TYPE TEXT,
ALTER COLUMN "availabilityDuration" SET NOT NULL,
ALTER COLUMN "availabilityDuration" SET DEFAULT 60;

-- CreateTable
CREATE TABLE "PriceAlert" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "targetPrice" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "triggeredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PriceAlert_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PriceAlert_listingId_active_idx" ON "PriceAlert"("listingId", "active");

-- CreateIndex
CREATE INDEX "PriceAlert_userId_createdAt_idx" ON "PriceAlert"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "PriceAlert_userId_listingId_key" ON "PriceAlert"("userId", "listingId");

-- AddForeignKey
ALTER TABLE "ListingSignals" ADD CONSTRAINT "ListingSignals_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ListingPoiSummary" ADD CONSTRAINT "ListingPoiSummary_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ListingFingerprint" ADD CONSTRAINT "ListingFingerprint_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ListingEmbedding" ADD CONSTRAINT "ListingEmbedding_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PriceAlert" ADD CONSTRAINT "PriceAlert_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PriceAlert" ADD CONSTRAINT "PriceAlert_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;
