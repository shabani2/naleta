-- Aligne le ticket de quarantaine sur les formats détectés et décodés par l'application.
ALTER TABLE "MediaUpload"
  DROP CONSTRAINT "MediaUpload_mimeType_check",
  ADD CONSTRAINT "MediaUpload_mimeType_check"
    CHECK ("mimeType" IN (
      'image/jpeg', 'image/png', 'image/webp', 'image/gif',
      'image/avif', 'image/tiff', 'image/bmp'
    ));
