-- Migration M2 rédigée à la main (même méthode que 0001_init).
-- Valider sur un poste avec Docker : `pnpm db:migrate:dev` (zéro dérive attendue).
-- CreateTable
CREATE TABLE "Portrait" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "profession" TEXT NOT NULL,
    "locationLabel" TEXT,
    "province" TEXT,
    "bioExcerpt" TEXT NOT NULL,
    "bodyJson" JSONB NOT NULL,
    "bodyText" TEXT NOT NULL,
    "achievements" JSONB NOT NULL DEFAULT '[]',
    "categoryId" TEXT,
    "authorId" TEXT NOT NULL,
    "coverMediaId" TEXT,
    "status" "ArticleStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "firstPublishedAt" TIMESTAMP(3),
    "authorizationConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "seoTitle" TEXT,
    "seoDescription" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "reviewReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Portrait_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ArticlePortrait" (
    "articleId" TEXT NOT NULL,
    "portraitId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ArticlePortrait_pkey" PRIMARY KEY ("articleId", "portraitId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Portrait_slug_key" ON "Portrait"("slug");

-- CreateIndex
CREATE INDEX "Portrait_status_publishedAt_idx" ON "Portrait"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "Portrait_categoryId_status_publishedAt_idx" ON "Portrait"("categoryId", "status", "publishedAt");

-- CreateIndex
CREATE INDEX "Portrait_authorId_updatedAt_idx" ON "Portrait"("authorId", "updatedAt");

-- CreateIndex
CREATE INDEX "Portrait_province_status_publishedAt_idx" ON "Portrait"("province", "status", "publishedAt");

-- CreateIndex
CREATE INDEX "ArticlePortrait_portraitId_articleId_idx" ON "ArticlePortrait"("portraitId", "articleId");

-- AddForeignKey
ALTER TABLE "Portrait" ADD CONSTRAINT "Portrait_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Portrait" ADD CONSTRAINT "Portrait_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Portrait" ADD CONSTRAINT "Portrait_coverMediaId_fkey" FOREIGN KEY ("coverMediaId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArticlePortrait" ADD CONSTRAINT "ArticlePortrait_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "Article"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArticlePortrait" ADD CONSTRAINT "ArticlePortrait_portraitId_fkey" FOREIGN KEY ("portraitId") REFERENCES "Portrait"("id") ON DELETE CASCADE ON UPDATE CASCADE;
