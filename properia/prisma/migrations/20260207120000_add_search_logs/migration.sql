CREATE TABLE IF NOT EXISTS "domain_classification_logs" (
  "id" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "query_text" TEXT NOT NULL,
  "domain" TEXT NOT NULL,
  "score" DOUBLE PRECISION,
  "language" TEXT,
  CONSTRAINT "domain_classification_logs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "search_logs" (
  "id" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "query_text" TEXT NOT NULL,
  "normalized_query" TEXT,
  "hard_filters" JSONB,
  "intent_json" JSONB,
  "ranking_json" JSONB,
  "clicked_listing_id" TEXT,
  "domain" TEXT,
  "language" TEXT,
  CONSTRAINT "search_logs_pkey" PRIMARY KEY ("id")
);
