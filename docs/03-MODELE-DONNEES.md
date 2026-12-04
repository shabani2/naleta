# Modèle de données cible et migrations progressives

Ce document est un modèle logique, non un schema.prisma à recopier intégralement dès M1. Créer les entités par module; compléter les relations via migrations additives. Identifiants UUID, dates UTC, contraintes en DB et service, timestamps createdAt/updatedAt; références utilisateur désactivables plutôt que suppression en cascade. PostgreSQL 17, Prisma v7. Slugs ASCII normalisés par type, uniques, sans collision; immuables après première publication dans le MVP (évite liens cassés), changement avant publication autorisé. Ajouter des index adaptés aux listes et recherches; ne jamais inclure de secrets dans les DTO.

## M1 — utilisateurs, articles, catégories et couverture
| Entité | Attributs principaux et contraintes |
|---|---|
| User | id, email normalisé unique, displayName, passwordHash, role ADMIN/EDITOR, isActive, sessionVersion (int), createdAt, updatedAt. Aucun passwordHash dans les réponses. |
| Category | id, name, slug unique, description?, isActive, timestamps. Catégorie inactive masquée pour nouvelles publications; historique conservé. |
| MediaAsset | id, storageKey unique, mimeType, byteSize, width?, height?, altText?, credit?, uploaderId, createdAt; image locale privée par défaut. Les usages publics déterminent la visibilité, pas un flag arbitraire. |
| Article | id, title, slug unique, excerpt, bodyJson (TipTap validé), bodyText (dérivé serveur), categoryId, authorId (User), coverMediaId?, status, publishedAt?, firstPublishedAt?, seoTitle?, seoDescription?, createdAt, updatedAt, version (int), featured (bool). |
| AuditEvent | id, actorId? (nullable pour système), action, entityType, entityId?, requestId?, metadata JSON filtrée, createdAt; append-only applicatif. |

Article appartient à une catégorie, à un auteur interne, possède 0..1 couverture. Si images dans corps autorisées, relation `ArticleMedia(articleId, mediaId)` unique sur paire, extraite de bodyJson en transaction; sinon limiter M1 à couverture et activer inline M3. Décision retenue : couverture seule en M1, inline M3. Un article publié exige titre, chapô, corps non vide, catégorie active lors de publication, couverture avec alt ou justification décorative (photo éditoriale normalement informative), crédit si nécessaire. Index `(status,publishedAt)`, `(categoryId,status,publishedAt)`, `(authorId,updatedAt)`. Une publication mise en avant doit être publique pour apparaître.

## M2 — portraits
Portrait : id, slug unique, fullName, profession, locationLabel?, province?, bioExcerpt, bodyJson, bodyText, achievements JSON structuré (liste courte texte), coverMediaId?, authorId, categoryId?, status, publishedAt?, firstPublishedAt?, featured, seoTitle?, seoDescription?, version, timestamps. `ArticlePortrait(articleId,portraitId)` unique; relations ne sont visibles publiquement que si les deux contenus sont publiés. Pas de téléphone/email privé, ni de profil public utilisateur. Vérifier accord avant publication. Index statut/date, province/statut, nom normalisé si utile.

## M3 — multimédia
Video : id, title, slug unique, excerpt, descriptionJson, bodyText, provider (YOUTUBE/VIMEO), providerVideoId, sourceUrl normalisée, durationSeconds?, thumbnailMediaId?, transcript?, categoryId, authorId, status, publishedAt?, firstPublishedAt?, featured, seoTitle?, seoDescription?, version, timestamps. `ArticleMedia`, `PortraitMedia` pour images intégrées, paires uniques. `VideoArticle` et `VideoPortrait` pour relations éditoriales facultatives, paires uniques. Alt contextuel dans bodyJson, crédit par asset. Fichiers référencés ne sont pas supprimables; suppression non référencée seulement après contrôle transactionnel de toutes les relations, avec nettoyage robuste du stockage. Vidéos externes par identifiant normalisé; pas de téléchargement vidéo. Index statut/date/catégorie. Les droits de publication restent ceux du parent.

## M4 — contributions
Contribution : id UUID, publicReference aléatoire unique (non devinable, simple accusé de réception, pas endpoint public de suivi), kind (SELF/OTHER), submitterName, submitterEmail, subjectName?, title, storyText, profession?, locationLabel?, consentAt, consentVersion, rightsConfirmed, status, assignedToId?, resolutionReason? (interne), createdAt, updatedAt, version. Contact privé; téléphone non requis/non collecté par défaut. `ContributionNote(id, contributionId, authorId, note, createdAt)` interne. `ContributionConversion(contributionId unique, articleId unique nullable, portraitId unique nullable, createdById, createdAt)` avec exactement une cible via CHECK SQL; un seul brouillon produit par contribution au MVP. Index `(status,createdAt)`, assignation. Pas de fichiers publics dans contribution MVP; aucune pièce jointe avant validation spécifique. Prévoir purge contrôlée des contributions rejetées/archivées et anonymisation du contact après conversion si plus nécessaire; délai à valider avant prod (proposition 180 jours pour rejetées, aucune purge automatique avant validation).

## M5 — recherche
Pas de moteur externe. Construire une projection SQL `search_documents` (vue ou requête UNION ALL paramétrée) sur articles, portraits et vidéos publiés, avec id, type, slug, title, excerpt, bodyText, categoryId?, locationLabel?, publishedAt. PostgreSQL `to_tsvector('french', ...)`, `websearch_to_tsquery` et `ts_rank_cd`; préférer index GIN d'expression/colonnes générées sur tables source quand justifié. Si extension unaccent souhaitée, traiter immutabilité et index explicitement, sinon utiliser normalisation testée; pas de SQL interpolé. La vue n'est pas une table de données privées; filtrer publication à la source. Moteur cohérent immédiatement après publication/retrait. Filtre localisation seulement sur champs renseignés; pas de géolocalisation inventée.

### Implémentation M5 livrée le 3 décembre 2026

Article, Portrait et Video possèdent chacun `searchVector`, un `tsvector` avec
défaut vide et index GIN, décrit avec `Unsupported("tsvector")` dans Prisma.
Des triggers PostgreSQL remplissent le vecteur à partir des champs éditoriaux
publiés et le vident au retrait. Le dictionnaire `naleta_french` combine
normalisation des accents et racinisation française. La projection publique est
une requête `UNION ALL` paramétrée ; le DTO ne contient ni corps complet,
vecteur, données de compte, contribution ou note. Les migrations 0005 et 0006
font foi pour les fonctions, dictionnaires, triggers et index.

## M6 — paramètres et administration
Implémentation : migration `0007_administration`, flag `User.mustChangePassword`,
singleton `SiteSettings` avec CHECK `id = 'site'`. Champs réels : `name`, `tagline`,
`description`, `contactEmail`, `socialLinks`, `legalNotice`, `privacyPolicy`,
`legalApproved`, `version`, `updatedAt`. L’auteur d’une modification est porté par
l’événement d’audit transactionnel, sans duplication `updatedById` dans le singleton.
Le verrou transactionnel PostgreSQL `62461006` sérialise les mutations de comptes,
avec relecture de l’acteur et contrôle du dernier ADMIN actif. Les DTO excluent
les secrets. Le rôle DB de production peut lire et ajouter l’audit, sans le modifier.

SiteSettings singleton (id fixe, siteName, tagline, description, publicContactEmail?, socialLinks JSON validé, updatedById, updatedAt); compléter paramètres SEO globaux si besoin. User : gestion rôle/désactivation, changement de sessionVersion à chaque révocation; ne pas retirer/désactiver dernier ADMIN actif. AuditEvent append-only depuis M1, interface M6; durée de conservation à valider. Statistiques dérivées des données éditoriales (nombre publié, brouillons, à valider, contributions par statut), sans analytics visiteurs implicites.

## Machines d'état
Contenu Article/Portrait/Video : DRAFT -> IN_REVIEW (éditeur/admin); IN_REVIEW -> DRAFT (retour avec raison), IN_REVIEW -> PUBLISHED (admin); PUBLISHED -> ARCHIVED (admin); ARCHIVED -> DRAFT (admin). Aucun scheduling MVP; date publication fixée serveur, jamais future. Édition contenu publié : admin retire d'abord en ARCHIVED, réouvre en DRAFT puis valide/re-publie; pas de modification publique non validée, interruption explicitée à l'UI. `firstPublishedAt` conservée, `publishedAt` nouvelle date de mise en ligne. Suppression physique uniquement brouillon jamais publié, non référencé, par admin; sinon archive. Contrôles de version optimistes et audit dans transaction pour transitions.

Contribution : RECEIVED -> IN_REVIEW (assignation); IN_REVIEW -> NEEDS_INFO | ACCEPTED | REJECTED; NEEDS_INFO -> IN_REVIEW (après retour traité manuellement); ACCEPTED -> CONVERTED (transaction créant brouillon + lien); REJECTED/CONVERTED -> ARCHIVED (admin). Pas de statut public ni publication directe. Toute transition invalide retourne erreur de conflit; conversion idempotente (double clic ne crée pas de doublon). Les notes et contacts ne passent jamais automatiquement dans le brouillon. Voir permissions communes.
