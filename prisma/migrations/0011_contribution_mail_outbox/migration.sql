CREATE TABLE "ContributionMailOutbox" (
    "id" TEXT NOT NULL,
    "contributionId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "recipientUserId" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "availableAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),
    "outcome" TEXT,
    CONSTRAINT "ContributionMailOutbox_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ContributionMailOutbox_contributionId_fkey" FOREIGN KEY ("contributionId")
        REFERENCES "Contribution"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "ContributionMailOutbox_finishedAt_availableAt_idx" ON "ContributionMailOutbox"("finishedAt", "availableAt");
CREATE INDEX "ContributionMailOutbox_contributionId_idx" ON "ContributionMailOutbox"("contributionId");
