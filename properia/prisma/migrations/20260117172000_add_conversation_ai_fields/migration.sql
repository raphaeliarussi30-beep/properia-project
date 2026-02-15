DO $$ BEGIN
  CREATE TYPE "ConversationStatus" AS ENUM (
    'NEW',
    'ACTIVE',
    'COLD',
    'VISIT',
    'OFFER',
    'WON',
    'LOST',
    'ARCHIVED'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

ALTER TABLE "Conversation"
  ADD COLUMN "status" "ConversationStatus" NOT NULL DEFAULT 'NEW',
  ADD COLUMN "lastMessageAt" TIMESTAMP(3),
  ADD COLUMN "lastClientMessageAt" TIMESTAMP(3),
  ADD COLUMN "lastAdvertiserMessageAt" TIMESTAMP(3),
  ADD COLUMN "aiSummary" TEXT,
  ADD COLUMN "aiPreferences" JSONB,
  ADD COLUMN "aiLeadScore" INTEGER,
  ADD COLUMN "nextFollowUpAt" TIMESTAMP(3),
  ADD COLUMN "sourcePrompt" TEXT;

CREATE INDEX "Conversation_status_idx" ON "Conversation"("status");
CREATE INDEX "Conversation_lastMessageAt_idx" ON "Conversation"("lastMessageAt");
