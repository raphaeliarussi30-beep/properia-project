-- POI tables and functions
-- Requires PostGIS for geography(Point, 4326)
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS vector;

-- POI master table
CREATE TABLE "poi" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "tags" TEXT[] NOT NULL,
  "brand" TEXT,
  "description" TEXT,
  "latitude" DOUBLE PRECISION NOT NULL,
  "longitude" DOUBLE PRECISION NOT NULL,
  "geom" geography(Point, 4326) NOT NULL,
  "embedding" vector(768),
  CONSTRAINT "poi_pkey" PRIMARY KEY ("id")
);

-- Listing ↔ POI join table
CREATE TABLE "listing_poi" (
  "listing_id" TEXT NOT NULL,
  "poi_id" TEXT NOT NULL,
  "distance_m" INTEGER NOT NULL,
  CONSTRAINT "listing_poi_pkey" PRIMARY KEY ("listing_id", "poi_id"),
  CONSTRAINT "listing_poi_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "Listing"("id") ON DELETE CASCADE,
  CONSTRAINT "listing_poi_poi_id_fkey" FOREIGN KEY ("poi_id") REFERENCES "poi"("id") ON DELETE CASCADE
);

-- Indexes
CREATE INDEX "poi_geom_gist" ON "poi" USING GIST ("geom");
CREATE INDEX "poi_embedding_ivfflat" ON "poi" USING ivfflat ("embedding" vector_l2_ops) WITH (lists = 100);
CREATE INDEX "listing_poi_listing_id_idx" ON "listing_poi" ("listing_id");
CREATE INDEX "listing_poi_poi_id_idx" ON "listing_poi" ("poi_id");
CREATE INDEX "listing_poi_poi_id_distance_idx" ON "listing_poi" ("poi_id", "distance_m");

-- Rebuild listing_poi for a listing
CREATE OR REPLACE FUNCTION update_listing_poi(
  p_listing_id TEXT,
  p_latitude DOUBLE PRECISION,
  p_longitude DOUBLE PRECISION
)
RETURNS void AS $$
DECLARE
  ref geography(Point, 4326);
BEGIN
  ref := ST_SetSRID(ST_MakePoint(p_longitude, p_latitude), 4326)::geography;

  DELETE FROM "listing_poi" WHERE "listing_id" = p_listing_id;

  INSERT INTO "listing_poi" ("listing_id", "poi_id", "distance_m")
  SELECT
    p_listing_id,
    p."id",
    CAST(ST_Distance(p."geom", ref) AS INTEGER)
  FROM "poi" p
  WHERE ST_DWithin(p."geom", ref, 3000)
  ORDER BY ST_Distance(p."geom", ref) ASC
  LIMIT 300;
END;
$$ LANGUAGE plpgsql;

-- Embedding notes:
-- - poi.embedding is generated in the backend and stored here.
-- - query_embedding is generated from the user's text in the backend.
--
-- Example search (semantic POI -> listing):
-- WITH top_pois AS (
--   SELECT id
--   FROM poi
--   ORDER BY embedding <-> :query_embedding
--   LIMIT 50
-- ),
-- scored AS (
--   SELECT
--     lp.listing_id,
--     MAX(exp(-lp.distance_m / 800.0)) AS score,
--     MIN(lp.distance_m) AS min_distance
--   FROM listing_poi lp
--   JOIN top_pois tp ON tp.id = lp.poi_id
--   GROUP BY lp.listing_id
-- )
-- SELECT listing_id, score, min_distance
-- FROM scored
-- ORDER BY score DESC
-- LIMIT 50;
