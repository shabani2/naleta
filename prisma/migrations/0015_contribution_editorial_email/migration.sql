ALTER TABLE "ContributionMailOutbox"
  ADD COLUMN "editorialBody" TEXT,
  ADD COLUMN "recipientEmailFingerprint" TEXT,
  ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
