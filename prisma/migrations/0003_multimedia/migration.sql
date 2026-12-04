-- Migration M3 rédigée à la main (même méthode que 0001_init et 0002_portraits).
-- Valider sur un poste avec Docker : `pnpm db:migrate:dev` (zéro dérive attendue).
-- CreateEnum
CREATE TYPE "VideoProvider" AS ENUM ('YOUTUBE', 'VIMEO');

-- CreateTable
CREATE TABLE "Video" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "excerpt" TEXT NOT NULL,
    "descriptionJson" JSONB NOT NULL,
    "descriptionText" TEXT NOT NULL,
    "provider" "VideoProvider" NOT NULL,
    "providerVideoId" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "durationSeconds" INTEGER,
    "transcript" TEXT,
    "thumbnailMediaId" TEXT,
    "categoryId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "status" "ArticleStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "firstPublishedAt" TIMESTAMP(3),
    "seoTitle" TEXT,
    "seoDescription" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "reviewReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Video_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ArticleMedia" (
    "articleId" TEXT NOT NULL,
    "mediaId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ArticleMedia_pkey" PRIMARY KEY ("articleId", "mediaId")
);

-- CreateTable
CREATE TABLE "PortraitMedia" (
    "portraitId" TEXT NOT NULL,
    "mediaId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PortraitMedia_pkey" PRIMARY KEY ("portraitId", "mediaId")
);

-- CreateTable
CREATE TABLE "VideoArticle" (
    "videoId" TEXT NOT NULL,
    "articleId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VideoArticle_pkey" PRIMARY KEY ("videoId", "articleId")
);

-- CreateTable
CREATE TABLE "VideoPortrait" (
    "videoId" TEXT NOT NULL,
    "portraitId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VideoPortrait_pkey" PRIMARY KEY ("videoId", "portraitId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Video_slug_key" ON "Video"("slug");

-- CreateIndex
CREATE INDEX "Video_status_publishedAt_idx" ON "Video"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "Video_categoryId_status_publishedAt_idx" ON "Video"("categoryId", "status", "publishedAt");

-- CreateIndex
CREATE INDEX "Video_authorId_updatedAt_idx" ON "Video"("authorId", "updatedAt");

-- CreateIndex
CREATE INDEX "Video_provider_providerVideoId_idx" ON "Video"("provider", "providerVideoId");

-- CreateIndex
CREATE INDEX "ArticleMedia_mediaId_articleId_idx" ON "ArticleMedia"("mediaId", "articleId");

-- CreateIndex
CREATE INDEX "PortraitMedia_mediaId_portraitId_idx" ON "PortraitMedia"("mediaId", "portraitId");

-- CreateIndex
CREATE INDEX "VideoArticle_articleId_videoId_idx" ON "VideoArticle"("articleId", "videoId");

-- CreateIndex
CREATE INDEX "VideoPortrait_portraitId_videoId_idx" ON "VideoPortrait"("portraitId", "videoId");

-- AddForeignKey
ALTER TABLE "Video" ADD CONSTRAINT "Video_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Video" ADD CONSTRAINT "Video_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Video" ADD CONSTRAINT "Video_thumbnailMediaId_fkey" FOREIGN KEY ("thumbnailMediaId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArticleMedia" ADD CONSTRAINT "ArticleMedia_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "Article"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArticleMedia" ADD CONSTRAINT "ArticleMedia_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortraitMedia" ADD CONSTRAINT "PortraitMedia_portraitId_fkey" FOREIGN KEY ("portraitId") REFERENCES "Portrait"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortraitMedia" ADD CONSTRAINT "PortraitMedia_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VideoArticle" ADD CONSTRAINT "VideoArticle_videoId_fkey" FOREIGN KEY ("videoId") REFERENCES "Video"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VideoArticle" ADD CONSTRAINT "VideoArticle_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "Article"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VideoPortrait" ADD CONSTRAINT "VideoPortrait_videoId_fkey" FOREIGN KEY ("videoId") REFERENCES "Video"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VideoPortrait" ADD CONSTRAINT "VideoPortrait_portraitId_fkey" FOREIGN KEY ("portraitId") REFERENCES "Portrait"("id") ON DELETE CASCADE ON UPDATE CASCADE;
