-- DropIndex
DROP INDEX "Conversation_advertiserId_idx";

-- DropIndex
DROP INDEX "Conversation_advertiserLastReadAt_idx";

-- DropIndex
DROP INDEX "Conversation_assignedAgentId_idx";

-- DropIndex
DROP INDEX "Conversation_clientId_idx";

-- DropIndex
DROP INDEX "Conversation_clientLastReadAt_idx";

-- DropIndex
DROP INDEX "Conversation_lastMessageAt_idx";

-- DropIndex
DROP INDEX "Conversation_listingId_idx";

-- DropIndex
DROP INDEX "Conversation_organizationId_idx";

-- DropIndex
DROP INDEX "Conversation_status_idx";

-- DropIndex
DROP INDEX "Listing_organizationId_idx";

-- DropIndex
DROP INDEX "Message_senderId_idx";

-- DropIndex
DROP INDEX "Visit_advertiserId_idx";

-- DropIndex
DROP INDEX "Visit_clientId_idx";

-- DropIndex
DROP INDEX "Visit_listingId_idx";

-- DropIndex
DROP INDEX "Visit_scheduledAt_idx";

-- AlterTable
ALTER TABLE "Listing" ADD COLUMN     "viewCount" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Organization" ADD COLUMN     "logoUrl" TEXT;
