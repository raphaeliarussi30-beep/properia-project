ALTER TABLE "Listing" ADD COLUMN "assignedAgentId" TEXT;

CREATE INDEX "Listing_assignedAgentId_idx" ON "Listing"("assignedAgentId");

ALTER TABLE "Listing" ADD CONSTRAINT "Listing_assignedAgentId_fkey" FOREIGN KEY ("assignedAgentId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
