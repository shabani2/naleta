-- Migration M4 rédigée à la main (même méthode que les précédentes).
-- Valider sur un poste avec Docker : `pnpm db:migrate:dev` (zéro dérive attendue).
-- CreateEnum
CREATE TYPE "ContributionKind" AS ENUM ('SELF', 'OTHER');
CREATE TYPE "ContributionStatus" AS ENUM ('RECEIVED', 'IN_REVIEW', 'NEEDS_INFO', 'ACCEPTED', 'REJECTED', 'CONVERTED', 'ARCHIVED');

-- CreateTable
CREATE TABLE "Contribution" (
    "id" TEXT NOT NULL,
    "publicReference" TEXT NOT NULL,
    "idempotencyKey" TEXT,
    "kind" "ContributionKind" NOT NULL,
    "submitterName" TEXT NOT NULL,
    "submitterEmail" TEXT NOT NULL,
    "subjectName" TEXT,
    "title" TEXT NOT NULL,
    "storyText" TEXT NOT NULL,
    "profession" TEXT,
    "locationLabel" TEXT,
    "consentAt" TIMESTAMP(3) NOT NULL,
    "consentVersion" TEXT NOT NULL,
    "rightsConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "status" "ContributionStatus" NOT NULL DEFAULT 'RECEIVED',
    "assignedToId" TEXT,
    "resolutionReason" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Contribution_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContributionNote" (
    "id" TEXT NOT NULL,
    "contributionId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "note" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContributionNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContributionConversion" (
    "id" TEXT NOT NULL,
    "contributionId" TEXT NOT NULL,
    "articleId" TEXT,
    "portraitId" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContributionConversion_pkey" PRIMARY KEY ("id"),
    -- Exactement une cible : brouillon Article OU Portrait, jamais les deux ni aucune.
    CONSTRAINT "ContributionConversion_target_check" CHECK (("articleId" IS NULL) <> ("portraitId" IS NULL))
);

-- CreateIndex
CREATE UNIQUE INDEX "Contribution_publicReference_key" ON "Contribution"("publicReference");

-- CreateIndex
CREATE UNIQUE INDEX "Contribution_idempotencyKey_key" ON "Contribution"("idempotencyKey");

-- CreateIndex
CREATE INDEX "Contribution_status_createdAt_idx" ON "Contribution"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Contribution_assignedToId_status_idx" ON "Contribution"("assignedToId", "status");

-- CreateIndex
CREATE INDEX "ContributionNote_contributionId_createdAt_idx" ON "ContributionNote"("contributionId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ContributionConversion_contributionId_key" ON "ContributionConversion"("contributionId");

-- CreateIndex
CREATE UNIQUE INDEX "ContributionConversion_articleId_key" ON "ContributionConversion"("articleId");

-- CreateIndex
CREATE UNIQUE INDEX "ContributionConversion_portraitId_key" ON "ContributionConversion"("portraitId");

-- AddForeignKey
ALTER TABLE "Contribution" ADD CONSTRAINT "Contribution_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContributionNote" ADD CONSTRAINT "ContributionNote_contributionId_fkey" FOREIGN KEY ("contributionId") REFERENCES "Contribution"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContributionNote" ADD CONSTRAINT "ContributionNote_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContributionConversion" ADD CONSTRAINT "ContributionConversion_contributionId_fkey" FOREIGN KEY ("contributionId") REFERENCES "Contribution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContributionConversion" ADD CONSTRAINT "ContributionConversion_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "Article"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContributionConversion" ADD CONSTRAINT "ContributionConversion_portraitId_fkey" FOREIGN KEY ("portraitId") REFERENCES "Portrait"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContributionConversion" ADD CONSTRAINT "ContributionConversion_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
