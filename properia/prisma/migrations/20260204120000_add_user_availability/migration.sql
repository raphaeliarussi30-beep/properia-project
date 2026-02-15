ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "availabilityStart" TIME,
  ADD COLUMN IF NOT EXISTS "availabilityEnd" TIME,
  ADD COLUMN IF NOT EXISTS "availabilityDuration" INTEGER;
