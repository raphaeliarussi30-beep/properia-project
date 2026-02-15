ALTER TABLE "Organization"
  ADD COLUMN "inviteCode" TEXT NOT NULL;

CREATE UNIQUE INDEX "Organization_inviteCode_key" ON "Organization"("inviteCode");
