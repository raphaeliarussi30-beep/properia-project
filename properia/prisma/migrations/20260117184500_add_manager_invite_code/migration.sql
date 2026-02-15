ALTER TABLE "Organization"
  ADD COLUMN "managerInviteCode" TEXT;

CREATE UNIQUE INDEX "Organization_managerInviteCode_key" ON "Organization"("managerInviteCode");
