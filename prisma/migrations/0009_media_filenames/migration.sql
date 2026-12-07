-- Métadonnée facultative, sans déplacer ni renommer les fichiers existants.
ALTER TABLE "MediaAsset" ADD COLUMN "originalFilename" VARCHAR(180);
ALTER TABLE "MediaUpload" ADD COLUMN "originalFilename" VARCHAR(180);
