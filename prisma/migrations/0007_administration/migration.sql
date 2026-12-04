ALTER TABLE "User" ADD COLUMN "mustChangePassword" BOOLEAN NOT NULL DEFAULT false;
CREATE TABLE "SiteSettings" (
  "id" TEXT PRIMARY KEY DEFAULT 'site' CHECK ("id" = 'site'),
  "name" TEXT NOT NULL DEFAULT 'Naleta Story',
  "tagline" TEXT NOT NULL DEFAULT 'Raconter la RDC telle qu''elle est vraiment',
  "description" TEXT NOT NULL DEFAULT 'Un média éditorial et participatif consacré aux histoires congolaises.',
  "contactEmail" TEXT,
  "socialLinks" JSONB NOT NULL DEFAULT '[]',
  "legalNotice" TEXT NOT NULL DEFAULT '',
  "privacyPolicy" TEXT NOT NULL DEFAULT '',
  "legalApproved" BOOLEAN NOT NULL DEFAULT false,
  "version" INTEGER NOT NULL DEFAULT 1,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
-- Ne pas créer de compte ni remplacer les coordonnées configurées dans l'environnement.
