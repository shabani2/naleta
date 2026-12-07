CREATE TYPE "CommentStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

CREATE TABLE "VisitorComment" (
  "id" TEXT NOT NULL,
  "displayName" VARCHAR(60) NOT NULL,
  "body" VARCHAR(1500) NOT NULL,
  "status" "CommentStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "moderatedAt" TIMESTAMP(3),
  "articleId" TEXT,
  "portraitId" TEXT,
  "videoId" TEXT,
  "mediaId" TEXT,
  CONSTRAINT "VisitorComment_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "VisitorComment_single_target_check" CHECK (num_nonnulls("articleId", "portraitId", "videoId", "mediaId") = 1),
  CONSTRAINT "VisitorComment_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "Article"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "VisitorComment_portraitId_fkey" FOREIGN KEY ("portraitId") REFERENCES "Portrait"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "VisitorComment_videoId_fkey" FOREIGN KEY ("videoId") REFERENCES "Video"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "VisitorComment_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "MediaAsset"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "VisitorComment_status_createdAt_idx" ON "VisitorComment"("status", "createdAt");
CREATE INDEX "VisitorComment_articleId_status_createdAt_idx" ON "VisitorComment"("articleId", "status", "createdAt");
CREATE INDEX "VisitorComment_portraitId_status_createdAt_idx" ON "VisitorComment"("portraitId", "status", "createdAt");
CREATE INDEX "VisitorComment_videoId_status_createdAt_idx" ON "VisitorComment"("videoId", "status", "createdAt");
CREATE INDEX "VisitorComment_mediaId_status_createdAt_idx" ON "VisitorComment"("mediaId", "status", "createdAt");

CREATE TABLE "VisitorCommentAttempt" (
  "id" TEXT NOT NULL,
  "originHash" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "VisitorCommentAttempt_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "VisitorCommentAttempt_originHash_createdAt_idx" ON "VisitorCommentAttempt"("originHash", "createdAt");
CREATE INDEX "VisitorCommentAttempt_createdAt_idx" ON "VisitorCommentAttempt"("createdAt");
