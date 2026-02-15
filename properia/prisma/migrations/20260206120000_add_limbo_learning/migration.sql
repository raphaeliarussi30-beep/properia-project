-- CreateTable
CREATE TABLE "training_examples" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "query_text" TEXT NOT NULL,
    "labels_json" JSONB NOT NULL,
    "used_in_training" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "training_examples_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "limbo_queries" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "query_text" TEXT NOT NULL,
    "parsed_json" JSONB NOT NULL,
    "max_confidence" DOUBLE PRECISION NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',

    CONSTRAINT "limbo_queries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "training_examples_used_in_training_idx" ON "training_examples"("used_in_training");

-- CreateIndex
CREATE INDEX "limbo_queries_status_idx" ON "limbo_queries"("status");
