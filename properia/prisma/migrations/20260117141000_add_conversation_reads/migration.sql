ALTER TABLE "Conversation"
  ADD COLUMN "clientLastReadAt" TIMESTAMP(3),
  ADD COLUMN "advertiserLastReadAt" TIMESTAMP(3);

CREATE INDEX "Conversation_clientLastReadAt_idx" ON "Conversation"("clientLastReadAt");
CREATE INDEX "Conversation_advertiserLastReadAt_idx" ON "Conversation"("advertiserLastReadAt");
