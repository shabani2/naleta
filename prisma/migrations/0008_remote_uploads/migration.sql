CREATE TABLE "MediaUpload" (
  "id" TEXT PRIMARY KEY,
  "uploaderId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT,
  "sessionVersion" INTEGER NOT NULL,
  "storageKey" TEXT NOT NULL UNIQUE,
  "byteSize" INTEGER NOT NULL CHECK ("byteSize" BETWEEN 1 AND 5242880),
  "mimeType" TEXT NOT NULL CHECK ("mimeType" IN ('image/jpeg','image/png','image/webp')),
  "altText" TEXT,
  "credit" TEXT,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "claimedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "MediaUpload_uploaderId_createdAt_idx" ON "MediaUpload"("uploaderId","createdAt");
CREATE INDEX "MediaUpload_expiresAt_idx" ON "MediaUpload"("expiresAt");
