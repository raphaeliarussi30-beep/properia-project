/*
  Warnings:

  - Made the column `embedding` on table `poi` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "listing_poi" DROP CONSTRAINT "listing_poi_listing_id_fkey";

-- DropForeignKey
ALTER TABLE "listing_poi" DROP CONSTRAINT "listing_poi_poi_id_fkey";

-- DropIndex
DROP INDEX "poi_embedding_ivfflat";

-- DropIndex
DROP INDEX "poi_geom_gist";

-- AlterTable
ALTER TABLE "poi" ALTER COLUMN "embedding" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "listing_poi" ADD CONSTRAINT "listing_poi_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_poi" ADD CONSTRAINT "listing_poi_poi_id_fkey" FOREIGN KEY ("poi_id") REFERENCES "poi"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- RenameIndex
ALTER INDEX "listing_poi_poi_id_distance_idx" RENAME TO "listing_poi_poi_id_distance_m_idx";
