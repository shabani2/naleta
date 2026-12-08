-- Les contenus historiques restent en français ; aucune fiche dupliquée.
ALTER TABLE "Article" ADD COLUMN "sourceLanguage" TEXT NOT NULL DEFAULT 'fr';
ALTER TABLE "Portrait" ADD COLUMN "sourceLanguage" TEXT NOT NULL DEFAULT 'fr';
ALTER TABLE "Video" ADD COLUMN "sourceLanguage" TEXT NOT NULL DEFAULT 'fr';
ALTER TABLE "Article" ADD CONSTRAINT "Article_sourceLanguage_check" CHECK ("sourceLanguage" IN ('fr', 'en', 'sw'));
ALTER TABLE "Portrait" ADD CONSTRAINT "Portrait_sourceLanguage_check" CHECK ("sourceLanguage" IN ('fr', 'en', 'sw'));
ALTER TABLE "Video" ADD CONSTRAINT "Video_sourceLanguage_check" CHECK ("sourceLanguage" IN ('fr', 'en', 'sw'));
