# État du projet — journal de continuité

## Activation du staging — 4 décembre 2026

- Staging actif : **https://naleta-staging.vercel.app**. Projet Vercel
  `naleta-staging`, candidat applicatif Preview. La production métier reste
  le futur VPS ; aucun VPS n’a été déployé.
- Pipeline complète réussie :
  https://github.com/shabani2/naleta/actions/runs/47349962714
  (source `a547426d455b527214c784084736b38d9d36ace1`).
  Lint, types, 82 unitaires, 22 + 8 intégration, 3 tests S3, build,
  50 scénarios navigateur locaux et 10 scénarios S3 réussis sur Linux.
- Migrations Neon à jour et permissions du rôle poolé confirmées par le job.
  Le candidat puis le domaine stable passent santé SQL/R2 200, recherche 200,
  détail absent 404, admin anonyme 307 et robots 200 avec `Disallow: /`.
  Les réponses portent `noindex`. Accueil réel consulté, sitemap sans URL.
- Les deux clés R2 fournies par le propriétaire ont été limitées à Preview,
  branche `staging` ; elles étaient initialement ciblées Production dans Vercel.
  Elles restent non exportables et ne sont pas copiées dans GitHub. Le runner
  vérifie leur présence/portée par métadonnées ; Vercel construit le candidat
  avec les valeurs secrètes. La santé distante vérifie réellement le bucket.
- `STAGING_DEPLOY_ENABLED=true`. Secret CI Vercel installé par le propriétaire,
  secrets owner SQL et bypass dans GitHub Environment staging. Deployment
  Protection conservé ; l’accès humain peut demander une connexion Vercel.
  R2 public désactivé, CORS limité à l’origine stable et quarantaine 24 h.
- Particularité Vercel : premier déploiement obligatoirement étiqueté Production.
  Initialisation ponctuelle avec page statique technique sans données/secrets,
  `--prod --skip-domain`, sans alias. Tous les candidats applicatifs sont Preview.
- La CLI d’alias refusait le jeton limité au projet (`User not found`).
  `staging-alias.ts` utilise désormais l’API ciblée et vérifie projet, SHA,
  branche, état READY et cible avant la bascule. Le domaine stable est contrôlé
  après attribution. Dernier run : qualité et déploiement tous deux réussis.
- Aucun compte administrateur par défaut ni seed démo créé sur Neon. Le premier
  compte interne reste à initialiser avec les coordonnées choisies par le
  propriétaire, selon `13-STAGING.md`. Validation métier propriétaire inchangée.
- Sources et documentation sur la branche distante `staging`. Développement
  Docker conservé sur 3001/5433 ; services app et DB healthy. Aucun autre projet
  ni volume n’a été arrêté ou réutilisé.

## Session du 4 décembre 2026 — staging demandé par le propriétaire

- Architecture explicitement retenue : Next.js/Prisma sur Vercel, PostgreSQL
  Neon et stockage privé Cloudflare R2. Production future sur VPS. Aucun Render,
  nouveau backend autonome ou module fonctionnel supplémentaire.
- Ressources créées : Neon `naleta-staging` (`silent-glade-44185185`, Free,
  PostgreSQL 17, Francfort), DB/branche staging ; Vercel `naleta-staging`,
  Node.js 24, lié à `shabani2/naleta` ; R2 `naleta-staging` en WEUR.
- Huit migrations appliquées sur Neon. Rôle SQL applicatif distinct et limité
  créé ; URL propriétaire enregistrée dans GitHub Environment `staging`.
  Variables GitHub de projet/équipe/domaine configurées. Pas de seed démo,
  de données réelles ou de compte admin par défaut injectés dans Neon.
- R2 : accès public désactivé, CORS origine stable exacte et PUT seulement,
  expiration 24 h limitée à `staging/quarantine/`. Configurations relues via API.
- Adaptateur local/S3, upload direct signé vers quarantaine, finalisation
  authentifiée à usage unique, quotas et normalisation d’image. Migration
  additive `0008_remote_uploads`. Quatre formulaires utilisent le même parcours.
  Lectures privées/publications contrôlées en base, réponse `private, no-store`.
- Workflows Quality/Staging : contrôles isolés, build avant migration, candidat
  Preview, smoke avant bascule du domaine. Aucun déploiement `--prod`.
  `noindex`, robots fermé et sitemap vide en staging. Guide `13-STAGING.md`.
- Vérifications locales réussies : lint, types, 81 unitaires, 22 intégration
  usuels + 8 administration, 3 tests S3 réels sur MinIO isolé, build sans accès
  à une base de production. Migration 0008 appliquée en test et sur Neon.
  Parcours navigateur articles/vidéos/bibliothèque S3 : 10/10, desktop/mobile.
- Premier essai navigateur interrompu après un échec : démarrage intempestif
  d’un serveur dev par Playwright. Reconstruction puis relance avec serveur
  de recette unique et `PLAYWRIGHT_NO_SERVER=1` : 10/10 réussis.
- Régression complète locale : 49/50 au premier passage, dernière assertion
  de notification précisée puis scénario contribution desktop réussi. Les
  50 scénarios sont couverts, avec captures 360/768/1440 et contrôles axe.
- Docker : dépendances figées actualisées, Prisma régénéré et migration 0008
  appliquée au développement. Une dépendance native SWC Linux manquait après
  une interruption réseau ; même version 16.4.6 récupérée du registre officiel,
  puis redémarrage du seul service Naleta. App et DB healthy, santé HTTP 200.
  Audit production : aucune vulnérabilité connue.
- Sources complètes désormais versionnées et poussées sur `staging`.
  Correction d’une règle Git `media/` qui masquait les sources du module et
  ses routes ; seules les données racine `/media/` et `/data/` sont ignorées.
  `next-env.d.ts` reste généré et ignoré selon la documentation Next installée.
- Vercel : domaine `naleta-staging.vercel.app` attribué et vérifié, 13 variables
  Preview limitées à `staging` configurées, URL propriétaire absente. Deployment
  Protection conservé et secret de smoke enregistré dans GitHub Environment
  staging. `STAGING_DEPLOY_ENABLED=false` jusqu’aux deux clés manquantes.
- CI distante : erreurs de contexte YAML et checkout incomplet corrigées.
  Les images historiques MinIO ne sont plus publiques ; compilation du code
  amont figé, commit issu du tag signé vérifié via l’API GitHub. Les contrôles
  lint/types/unitaires/intégration/S3 passent désormais sur le runner Linux.
- Activation encore incomplète : la session Vercel OAuth refuse la création
  d’un jeton CI (403) ; connexion Cloudflare sans droit de créer le jeton R2.
  Il reste ces deux credentials, la fin du contrôle distant et la recette du
  déploiement. Aucune URL active annoncée sans preuve.
  Les fichiers locaux de secrets et outils ne sont pas versionnés.
- M1 à M6 conservent leur statut de validation propriétaire ci-dessous.

| Module | État | Commit / preuve | Validation propriétaire |
|---|---|---|---|
| M1 Articles | Implémenté à vérifier | Code complet, voir § session 2026-11-29 | Non |
| M2 Portraits | Implémenté à vérifier | Backend existant complété (détail public, back-office, accueil, nav, sitemap, tests), voir § session 2026-11-30 | Non |
| M3 Multimédia | Implémenté à vérifier | Migration 0003, vidéos verticales, bibliothèque, images inline, voir § session 2026-11-30 | Non |
| M4 Contributions | Implémenté à vérifier par le propriétaire | Migration 0004, 59 tests unitaires, 13 intégration, 8 e2e M4 ; session 2026-12-02 | Non |
| M5 Recherche | Implémenté à vérifier par le propriétaire | Migrations 0005/0006, recherche unifiée, filtres, recommandations ; session 2026-12-02/03 | Non |
| M6 Administration | Implémenté à vérifier par le propriétaire | Migration 0007, comptes, audit, paramètres, dashboard, images standard et restauration testée ; sessions 2026-12-03/04 | Non |

## Environnement

**Actualisation du 2026-12-02 :** les blocages historiques ci-dessous ont été
levés pour l’installation pnpm et l’accès Docker. `node_modules` et
`pnpm-lock.yaml` sont présents. PostgreSQL 17.7 tourne sur 5433 ; les tests
utilisent une autre instance sur 5544 et une base `naleta_test_m4`.
Les anciennes descriptions sont conservées pour la continuité.

- OS hôte : Windows. Docker Desktop 28.0.4 + Compose v2.34.0 présents.
- Ports 3001 (app) et 5433 (DB) libres au contrôle (3000 inoccupé au moment du test).
- Blocage réseau : le proxy local coupe les gros paquets vers registry.npmjs.org
  (ECONNRESET en masse). `pnpm install` et `npm install` n'ont pas abouti ici :
  pas de `node_modules`, pas de `pnpm-lock.yaml` (à générer au premier
  `pnpm install` réussi). Choix du propriétaire : livrer sans installation locale.
- Blocage Docker : le démon exige un shell à privilèges élevés
  (`must be run with elevated privileges`). Aucun conteneur démarré ici.

## Dernière intervention — 2026-11-29 (M1, session unique)

- Demande : implémenter uniquement le module 01 (docs/prompts/01-LANCEMENT.md).
- Dépôt inspecté et écarts : dépôt vide (docs seules). Scaffolding manuel complet
  plutôt que create-next-app (contrôle des versions). Versions vérifiées au registre :
  next 16.4.6, react 19.3.1, prisma/@prisma/client/@prisma/adapter-pg 7.10.1,
  next-auth 5.0.0-beta.32, zod 4.6.7, tailwindcss 4.3.5, tiptap 3.35.1, sharp 0.35.6,
  vitest 5.1.2, playwright 1.65.1, pg 8.23.1, TS 5.9.3, eslint 10.16.0.
- Fonctionnalités livrées : socle Next/TS/pnpm, Docker dev + prod + migrate,
  Prisma M1 (User, Category, MediaAsset, Article+reviewReason, LoginAttempt,
  AuditEvent) + migration 0001_init rédigée à la main (à valider par
  `prisma migrate dev`), seed démo + bootstrap admin idempotent, Auth.js
  Credentials + rate-limit persistant + sessionVersion, shell admin responsive,
  dashboard compteurs réels, CRUD catégories (suppression refusée si référencée),
  éditeur TipTap + upload couverture + workflow complet (brouillon → relecture →
  publication → retrait → réouverture, retours motivés, conflits de version),
  front public (accueil une+secondaires+grille+mission, histoires filtrables
  paginées, détail immersif + partage + SEO/OG/JSON-LD, à-propos, contact avec
  état neutre, 404, sitemap, robots), santé, médias privés contrôlés.
- Non livré (hors M1) : portraits, vidéos, contributions, recherche, comptes M6.
- Fichiers créés : package.json (versions exactes), configs, Dockerfile,
  compose.yaml, compose.prod.yaml, prisma/*, scripts/admin-bootstrap.ts,
  src/{auth,app,components,features,lib,styles}, tests/{unit,integration,e2e},
  README, .env.example, .gitignore. Aucune donnée réelle, aucun secret.
- Résultats lint / types / unit / intégration / e2e / build / Docker / UI :
  **non exécutés ici** (pas de dépendances installées, pas de Docker utilisable
  sans élévation). Code relu statiquement ; diagnostics IDE : seules erreurs =
  modules manquants (attendus sans node_modules). Test de non-installation :
  `pnpm install` ×2 et `npm install` ×2 tués par ECONNRESET répétés (journaux
  partiels conservés hors dépôt).
- Captures : aucune (aucun rendu exécuté).
- Risques : migration 0001 rédigée à la main (valider par `migrate dev` avant
  `deploy`) ; TipTap v3 + Next 16 + Auth.js beta à confirmer au premier build ;
  e2e partiellement fragile (sélection du dernier article) ; e2e nécessite
  navigateurs Playwright (`pnpm exec playwright install --with-deps`).
- Recette manuelle (sur machine avec réseau + Docker élevé) :
  1. `pnpm install`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`.
  2. `cp .env.example .env` (+ secrets), `docker compose up -d --build`.
  3. `docker compose exec app pnpm db:migrate:dev`
     (zéro dérive attendue), `admin:bootstrap`, `db:seed`.
  4. http://localhost:3001 (accueil vide institutionnel), connexion admin,
     créer brouillon → corps → couverture + alt → soumettre → publier →
     vérifier public + sitemap, retirer → vérifier 404 public, catégories,
     rédacteur (pas de publication ni catégories), 360/768/1440 + clavier.
  5. `TEST_DATABASE_URL=<base test> pnpm test:integration` ;
     `pnpm test:e2e` avec comptes E2E_* (navigateurs installés).
- Validation propriétaire (oui/non, date) : Non.
- Prochaine tâche (sans l'exécuter) : M2 Portraits, après validation M1.

## Journal des sessions

- 2026-11-29 : M1 implémenté (code + docs), vérifications automatiques reportées
  (réseau + Docker bloqués sur ce poste). En attente de validation propriétaire.
- 2026-11-30 : M2 complété sur instruction explicite du propriétaire (sans
  validation M1 préalable, à ses risques). Socle backend existant conservé
  (migration 0002, service, schémas, actions). Ajouts : détail public
  `/portraits/[slug]` (photo 4:5, récit, réalisations, histoires associées,
  JSON-LD Person), liens réciproques sur `/histoires/[slug]`, section Portraits
  sur l'accueil, lien Portraits (nav + pied de page), sitemap portraits,
  back-office `/admin/portraits` (liste, nouveau, éditeur + workflow complet +
  sélection d'histoires liées), compteurs et file portraits sur le dashboard,
  `isMediaPublic` étendu aux couvertures de portraits. Tests ajoutés :
  unit (schémas), intégration (workflow + visibilité relation des deux côtés),
  e2e (parcours publication/retrait). Vérifications non exécutées ici
  (mêmes blocages : pas de node_modules, pas de Docker élevé). Recette et
  captures à faire sur machine outillée.
- Risque M2 : la sélection d'histoires liées affiche les 20 articles les plus
  récents (pas de recherche) ; prévoir une recherche si le volume augmente.
- 2026-11-30 : M3 complété sur instruction explicite du propriétaire. Migration
  0003 (Video + ArticleMedia + PortraitMedia + VideoArticle + VideoPortrait).
  Ajouts : verticale vidéos complète (brouillon → relecture → publication →
  retrait, miniature 16:9, transcription, liaisons articles/portraits,
  `/videos`, `/videos/[slug]` click-to-load + JSON-LD VideoObject, section
  accueil, nav, sitemap, dashboard), bibliothèque `/admin/medias` (recherche,
  filtre d'usage, suppression admin si aucune référence, reprise fichier
  documentée), images inline TipTap (assetId + alt, relations maintenues en
  transaction, rendu public, sélecteur dans les éditeurs articles/portraits),
  visibilité médias étendue (miniatures + inline), CSP frames restreinte aux
  providers + nosniff/referrer. Vérifications non exécutées ici (mêmes
  blocages : pas de node_modules, pas de Docker élevé). Dépendance ajoutée :
  `@tiptap/extension-image@3.35.1` (même ligne que les autres TipTap) —
  `pnpm install` requis sur machine outillée.
- Risque M3 : filtre d'usage de la bibliothèque calculé sur 500 médias max
  puis paginé en mémoire ; recherches au-delà à traiter côté base si le
  volume augmente. Sélection de contenus liés limitée aux 20 plus récents
  (articles, portraits), comme M2.
- Trouvaille M2 (code M1) : `mediaUrl` utilisé dans
  `src/features/media/service.ts` sans être importé (erreur `pnpm typecheck`
  garantie) ; import corrigé ici. `site` inutilisé dans
  `generateMetadata` de `/histoires/[slug]` (pré-existant, laissé tel quel).
- 2026-11-30 : installation des dépendances demandée par le propriétaire.
  `pnpm install` échoue avec `ECONNRESET`/`ETIMEDOUT` vers
  `registry.npmjs.org`; `pnpm install --offline` échoue avec
  `ERR_PNPM_NO_OFFLINE_META` pour `@prisma/adapter-pg@7.10.1`. Aucun
  `pnpm-lock.yaml` ni `node_modules` généré ; installation à retenter avec
  accès au registre npm.


## Session 2026-12-02 — finalisation M4 sur autorisation du propriétaire

### Périmètre livré

- Migration additive `0004_contributions` appliquée ; aucun reset de base.
- Formulaire public : SELF/OTHER, limites serveur, deux accords explicites,
  consentement `v2`, référence opaque, idempotence, honeypot neutre, quota atomique
  PostgreSQL, IP ignorée hors proxy approuvé, erreurs au champ et saisie conservée.
- File interne : statut, date UTC, assignation, pagination et compteur. Examen,
  demande de précisions, reprise, acceptation, rejet motivé et archivage admin.
- Conversion unique transactionnelle article/portrait, contenu TipTap texte sûr,
  champs publics explicites pour le portrait, aucun repli sur le nom privé,
  liens réciproques internes contribution/brouillon. Correction du prédicat des slugs.
- Rectification des coordonnées et effacement confirmé du dossier privé archivé,
  réservés aux admins, audit sans coordonnées ni récit. Les notes sont verrouillées
  contre l’archivage/effacement concurrent et refusées après archivage.
- États chargement/erreur, dialogue accessible, navigation sans débordement après
  ajout du CTA, captures formulaire/file/dossier à 360/768/1440.
- Corrections du socle nécessaires à l’exécution M4 : types React `useActionState`,
  options TipTap/Sharp, mises à jour scalaires Prisma avec contrôle de version,
  relation inverse Category/Portrait, configuration Vitest et base d’intégration
  réellement isolée, chargement `.env` Prisma, convention `proxy.ts`, Docker dev
  avec génération Prisma et copie correcte des migrations dans le stage migrate.
- Dépendances installées, versions maintenues sauf ESLint 9.39.5 compatible avec
  les plugins installés. Lockfile committé avec package et configuration pnpm :
  `686df13` (`chore: pin dependencies and add reproducible pnpm lockfile`).
  Le reste du dépôt préexistant reste non suivi/modifié : aucun commit global imposé.

### Vérifications effectivement réalisées

- `pnpm install` réussi ; `pnpm install --frozen-lockfile --offline` réussi.
- `pnpm lint` : aucune erreur ni avertissement après corrections.
- `pnpm typecheck` : réussi.
- `pnpm test` : **59 tests réussis**, 10 fichiers.
- Intégration sur PostgreSQL 17.7 isolé : **13 tests réussis**, 4 fichiers M1–M4.
  Inclut quotas simultanés, soumissions idempotentes, conversion concurrente,
  confidentialité, permissions, versions, rectification et effacement.
- `pnpm build` : production compilée avec succès ; pas de changement de major.
- Les migrations 0001–0004 ont été appliquées sur développement et test ;
  `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma
  --exit-code` : **aucune différence**, également vérifié dans Docker.
- Image Docker dev construite ; app et DB saines sur 3001/5433.
  Smoke : `/`, `/histoires`, `/apporter-mon-histoire`, `/api/health` = 200 ;
  `/admin/contributions` anonyme = redirection 307.
- Redémarrage app + DB : une ligne PostgreSQL et un fichier témoin restent présents ;
  les deux témoins ont ensuite été supprimés par identifiant/chemin exact.
- Aucun autre projet Docker ni port 3000 n’a été arrêté.
- Navigateurs : téléchargement Chromium Playwright échoué (réseau) ; tests exécutés
  avec le navigateur Edge installé et les profils Playwright desktop/mobile.
- Captures et traces : `test-results/e2e/`, résultats textuels locaux dans
  `.tools/verification/` (ignorés par Git).
- Playwright M4 : **8 tests réussis**, profils desktop et mobile via Edge.
  Parcours anonyme → rédaction → conversion → publication → lecture → retrait,
  formulaire invalide avec saisie préservée, accès direct anonyme refusé,
  file/dossier responsive. Axe WCAG 2 A/AA : aucune violation sur formulaire
  et dossier M4. **18 captures** à 360/768/1440 (formulaire, file, dossier).
- Balayage axe des cinq pages publiques M1 : cinq tests réussis (aucune violation
  critique). Le contrôle de régression a également corrigé les sélecteurs alt
  devenus ambigus depuis M3 et ajouté le H1 manquant de l’accueil, vide ou publié.

### Limites et recette propriétaire

- Textes de consentement, durée de conservation, identité du responsable du
  traitement et politique de sauvegarde à valider avant exposition publique.
- En streaming Next, l’écran « Page introuvable » peut répondre HTTP 200 après
  retrait. Le contenu est absent et le service renvoie `null` ; garantir HTTP 404
  avant streaming reste un point SEO du socle, explicitement non validé ici.
- Avertissements non bloquants : dépréciation de requêtes pg concurrentes dans
  une transaction, avertissement Vitest sur le chargement natif futur, détection
  OpenSSL dans l’image slim. Les commandes exécutées ci-dessus ont abouti.
- Image de production standalone/job migrate : structure corrigée, mais seule
  l’image **dev** a été construite et démarrée pendant cette session ; pas de
  déploiement externe ni de recette complète d’exploitation M6.
- Procédure reproductible, commandes et confidentialité : `docs/08-RECETTE-M4.md`.
- Prochain module : **M5 Recherche**, uniquement après validation explicite du propriétaire.
- Validation propriétaire : **Non**. La finalisation technique ne vaut pas recette client.


### Résultat final de la recette navigateur M4 et de la régression ciblée

- M4 : **8/8 tests réussis** (desktop + mobile), dont publication/retrait,
  confidentialité et accès anonyme ; aucune violation axe sur les écrans ciblés.
- Régression desktop exécutée en suites ciblées après correction des scénarios :
  **3/3 Articles**, **2/2 Portraits**, **1/1 workflow Vidéos**, **1/1 bibliothèque**.
  Les cinq balayages axe publics ont également réussi. Ce total ne signifie pas
  une exécution complète de M1–M3 sur tous les navigateurs et appareils.
- Tests anciens corrigés : sélecteur alt explicite, attente d’un véritable ID
  après création (ne pas accepter `/nouveau`), clic Téléverser dans la bibliothèque,
  attente des réglages persistés avant transition vidéo, accès rédacteur refusé
  avec retour au dashboard (session conservée). Aucune assertion de droits retirée.
- Le formulaire de bibliothèque conserve son élément avant `await` pour réinitialiser
  le bon formulaire après téléversement (évite un `currentTarget` nul).
- Le statut HTTP 404 en streaming et la recette de l’image de production restent
  les limites explicitement décrites plus haut. M4 est **implémenté à vérifier par
  le propriétaire**, sans lancement de M5.

## Session 2026-12-02/03 — module 5, recherche et découverte

### Autorisation et état initial

- Demande explicite du propriétaire de poursuivre M5, puis de continuer le 3 décembre.
  Les validations propriétaire M1–M4 restent non renseignées ; aucune validation
  client n’a été déduite de cette autorisation de travail.
- Recherche absente au départ. Relations articles/portraits/vidéos présentes,
  recommandations dispersées et non bornées globalement sur les pages de détail.
- Dépôt déjà largement non suivi par Git avant M5 ; ces fichiers ont été préservés.
  Aucune nouvelle dépendance : `package.json` et le lockfile épinglé restent inchangés.

### Implémentation

- Migrations 0005 et 0006 : extension PostgreSQL `unaccent`, configuration française,
  fonction de pondération, vecteurs `tsvector` maintenus par triggers transactionnels,
  remplissage de l’existant et trois index GIN. Champs Prisma et index documentés.
  Les contenus ne sont pas supprimés ni réinitialisés.
- `src/features/search/` : validation, URL canonique, service SQL paramétré unifié,
  formulaire avec primitives shadcn, cartes et recommandations.
- `/recherche` : terme, type, rubrique, province, pertinence/date, pagination 12,
  filtres actifs supprimables, réinitialisation, états vide/chargement/erreur,
  métadonnées `noindex, follow`. Aucun ajout de la recherche au sitemap.
- Champs du header desktop et du menu mobile. Filtres mobiles dans un Sheet.
  Navigation ajustée pour conserver le CTA contribution sans débordement.
- Pages de détail Articles/Portraits/Vidéos : quatre contenus associés maximum,
  liens explicites avant récents de même rubrique ; publications et dates vérifiées
  aux deux extrémités. Suppression des anciens blocs de recommandations redondants.
- Liste Histoires : lien vers la découverte unifiée. Alias `/innovations` vers
  une rubrique active réelle ou la recherche générale, sans nouvelle entité.
- Fixtures isolées, tests unitaires/intégration/navigateur, benchmark et smoke
  de persistance reproductibles. Données de démonstration étiquetées et nettoyées.
- Recette : `docs/09-RECETTE-M5.md`. Modèle, décisions et README actualisés.

### Vérifications exécutées et résultats

- `pnpm lint` : réussi sans erreur ni avertissement.
- `pnpm typecheck` : réussi.
- `pnpm test` : **74 tests réussis**, 11 fichiers.
- Intégration PostgreSQL isolée M1–M5 : **22 tests réussis**, 5 fichiers,
  dont 9 M5 (accents/flexions, profession/transcription, filtres combinés,
  visibilité, absence de PII, pagination stable, pondération, transitions,
  recommandations, paramètres SQL/XSS et rubriques désactivées).
- `pnpm build` : production compilée avec succès après les vecteurs persistés.
- Playwright M5 : **10/10 tests réussis**, Edge avec profils desktop et mobile.
  Recherche, navigation, filtres shadcn, retrait immédiat, URL canonique, états
  vide/erreur, confidentialité, contenus associés et contrôle axe WCAG A/AA.
- Régression M1–M4 : **30/32 scénarios réussis au premier passage**, puis les
  **2 parcours M4 en échec ont réussi après correction du test**. Le test lisait
  la liste avant sa réception par streaming et cherchait une pagination inexistante.
  Attente explicite des éléments réels ajoutée ; aucune permission ni assertion
  métier désactivée. Tous les scénarios ciblés sont finalement vérifiés.
- Captures M5 : six PNG à 360/768/1440 dans `test-results/m5/`, profils desktop/mobile.
  Contrôle visuel desktop effectué, pas de débordement aux largeurs testées,
  aucune violation axe sur la page de recherche testée.
- Migrations 0005/0006 appliquées sur développement et test ; client Prisma régénéré
  sur l’hôte et dans Docker. `prisma migrate diff ... --exit-code` : aucune différence,
  également vérifié dans le conteneur.
- Docker app et DB sains sur 3001/5433 après redémarrage de l’app. Smoke : santé,
  recherche vide, recherche textuelle et filtre invalide = 200 avec écran approprié ;
  alias `/innovations` = redirection 307. Le premier appel juste après restart
  a été refusé pendant le démarrage ; les appels après readiness ont réussi.
- Smoke de persistance sur la base de test : contenu, vecteur, dictionnaire et trois
  GIN conservés après redémarrage PostgreSQL ; fixtures et marqueur nettoyés.
- Aucun arrêt ni réutilisation des conteneurs, ports ou volumes d’autres projets.

### Performance et limites

- Première variante avec calcul du vecteur en lecture : benchmark expiré à 180 s.
  Cause corrigée avec vecteurs persistés et triggers, migration 0006.
- Benchmark réussi sur 5 027 contenus ajoutés, 25 mesures échauffées/scénario :
  p95 45,2 ms terme rare, 203,8 ms terme fréquent, 126,7 ms sans terme.
  Plans `EXPLAIN ANALYZE BUFFERS` : GIN utilisés pour les deux recherches textuelles.
  Matériel et rapport complet : `docs/verification/m5-search-performance.json`.
  Mesures locales, aucune garantie de production.
- Pas de correction orthographique ni d’autocomplétion, conformément au périmètre.
  Le filtre province exclut articles/vidéos et portraits non localisés, effet annoncé.
- Panne complète PostgreSQL non injectée dans les tests navigateur ; écran d’erreur
  de paramètres et reprise `error.tsx` présents. Pas de recette Safari/iOS native.
- Les limites M4 concernant HTTP 404 en streaming et la recette de l’image de
  production/exploitation restent ouvertes ; aucune conformité légale nouvelle revendiquée.
- **M5 implémenté à vérifier par le propriétaire. Validation propriétaire : Non.**
- Prochain module : **M6 Administration**, uniquement sur nouvelle instruction explicite.

## Session 2026-12-03 — M6 Administration

- Autorisation explicite de commencer M6, puis de continuer. Aucune validation
  propriétaire de M1–M5 n’est déduite de cette demande.
- Gestion des comptes : création temporaire, contrôle serveur du changement
  obligatoire, changement personnel avec ancien secret et quota persistant,
  nom/rôle/activité, versions optimistes, reset et révocation. Aucun auteur supprimé.
  Verrou transactionnel commun et relecture de l’acteur pour les mutations M6.
- Audit admin filtré/paginé en lecture seule, détails allowlistés sans coordonnées,
  textes ni slugs. Comptes et paramètres audités dans leur transaction.
- Singleton de paramètres versionné ; identité et contact en base, liens HTTPS,
  textes légaux échappés et affichés seulement après confirmation explicite.
  Pas de texte juridique inventé ni de conformité revendiquée.
- Dashboard unifié, compteurs par statut, file de relecture et contributions,
  tendances des premières publications par semaine UTC sur huit semaines.
- Catégories : slug stable, références aux trois types vérifiées ; confirmation
  accessible de suppression. Bibliothèque : filtre d’usage exécuté en DB,
  limite historique de 500 supprimée. Filtres admin invalides contrôlés.
- États chargement/erreur globaux admin, navigation et menu personnel actualisés.
- Migration 0007 appliquée sur développement et test, client régénéré dans Docker,
  diff Prisma sans différence. Aucune migration destructive ou reset.
- Polices Inter/Manrope latines locales, licences OFL conservées : le build Linux
  a révélé l’échec de téléchargement Google Fonts ; dépendance réseau supprimée.
- Audit des dépendances : Effect transitif vulnérable corrigé par override 3.22.1
  épinglé, sans changement de major ; audit production ensuite sans vulnérabilité connue.
- Exploitation : port loopback et projet prod distinct par défaut, rôle DB applicatif
  sans DDL et sans modification d’audit, job migration séparé, bootstrap audité
  et mot de passe temporaire, script sauvegarde/restauration cohérente en maintenance.
- Guides : `docs/10-GUIDE-ADMINISTRATION.md`, `docs/11-EXPLOITATION.md`.
- Résultats déjà obtenus : 78 unitaires ; 22 intégrations de régression et 8 M6
  sur base éphémère dédiée ; 6 e2e M6, desktop/mobile. Captures 360/768/1440
  sur dashboard/comptes/audit/paramètres, contrôles axe A/AA sans violation.
- Régression navigateur : 37/42 au premier passage, trois échecs et deux scénarios
  non exécutés après échec d’une suite sérielle. Relances : M4 2/2 et Articles 6/6
  réussis. Timeout M4 à 180 s pour le parcours complet ; assertion d’URL de refus
  ajustée au paramètre `erreur=acces`, sans retrait d’assertion de droits.
- Lint et types limités explicitement aux sources/tests/scripts/configs ; les caches
  de dépendances et artefacts ne sont pas du code projet. Contrôles conservés.
- Recette de build Docker standard, sauvegarde/restauration et vérifications finales
  encore en cours au moment de cette entrée. Les échecs réseau npm/Docker Hub
  et la première construction Linux bloquée par Google Fonts sont conservés dans
  les journaux locaux `.tools/verification/` ; aucun succès n’est présumé.
- Validation propriétaire : Non. Aucun module supplémentaire ni déploiement externe.

### Clôture technique M6 — 2026-12-04

- Images standard runner/migrate construites avec lockfile gelé et base Node
  épinglée par digest. Build sans DB réelle réussi ; polices locales conservées.
- Recette production locale sur 3102, UID 1001, DB non exposée sur l’hôte,
  job migrate terminé, rôle applicatif distinct : modification de l’audit refusée.
- Sauvegarde DB + médias exécutée en maintenance, manifeste SHA-256. Restauration
  sur projet/base/volumes distincts à 3103 réussie. Fichier témoin 126 octets et
  SHA-256 identiques, contenu et vecteur français retrouvés après restauration
  et après redémarrage app/PostgreSQL. Santé/recherche/contenu/image = HTTP 200,
  brouillon réel = HTTP 404, aucune donnée privée de ce brouillon dans le HTML.
- Limite HTTP 404 M4 corrigée : métadonnées bloquantes et notFound, skeleton de
  liste placé sous `histoires/(liste)` sans changer les URL. Portraits/vidéos
  absents également HTTP 404. Deux tests HTTP desktop/mobile réussis après correction.
- M6 navigateur : six parcours de gestion/paramètres/droits réussis, plus les deux
  contrôles HTTP précédents. Captures et axe réalisés à 360/768/1440.
- Régression initiale 37/42, puis Articles 6/6 et M4 2/2 : les scénarios initialement
  échoués/non exécutés sont couverts. Parcours M4 ensuite étendu à la recherche et
  disparition après retrait, réussi sur mobile puis desktop (44,5 s à la relance).
- Reprise : la base test était arrêtée. Premier scénario desktop expiré avant
  formulaire ; base relancée et santé vérifiée avant nouvelle exécution réussie.
  Aucun quota ou contrôle de sécurité désactivé. App de développement redémarrée
  sur 3001, dépendances Docker actualisées et client Prisma régénéré.
- Commande d’intégration complète : 22 tests usuels + 8 M6 dans base éphémère,
  sans scénarios ignorés. Unitaires 78. Lint/types/build, migration et audit
  de dépendances consignés dans les logs locaux. Recette détaillée :
  `docs/12-RECETTE-M6.md`, guides administration et exploitation voisins.
- Les premiers échecs de scripts/CLI (apostrophes PowerShell et option create
  non supportée) ont été corrigés avant la sauvegarde/restauration réussie ;
  les procédures du guide correspondent aux commandes réellement exécutées.
- Restent à décider avant ouverture : domaine/TLS/hébergement, textes légaux et
  consentements, droits du logo, conservation, RPO/RTO/rétention/chiffrement,
  surveillance et recette Safari/iOS. CSP stricte de scripts par nonce non livrée.
- **M6 implémenté à vérifier. Validation propriétaire : Non.**
  Aucune extension automatique du périmètre et aucun déploiement externe.

### Contrôles de clôture

- Versions et lockfile M6 committés : `2ded202` (`chore: pin patched Effect and
  wire M6 verification`). Le reste des sources déjà non suivies reste préservé.
- Les anciens types Next générés pour `histoires/page` ont été conservés dans
  `.tools/m6-previous-generated-types`, puis `next typegen` a régénéré les routes.
  Aucun contrôle TypeScript n’a été désactivé. Le premier check sur ces fichiers
  périmés était en échec ; le contrôle après régénération réussit.
- La reprise confirme 78 tests unitaires et l’audit production sans vulnérabilité
  connue. Parcours étendu recherche/publication/retrait : mobile réussi et relance
  desktop réussie, sans suppression d’assertion.

## Logo fourni et bootstrap interactif — 4 décembre 2026

- Le propriétaire fournit `social media naleta.jpg` et demande son utilisation
  comme logo. Original copié sans retouche dans `public/brand/naleta-story.jpg`.
  Le composant partagé cadre les marges avec CSS et Next Image optimise la
  livraison. En-tête public, pied de page et navigation admin utilisent ce logo.
  Le nom accessible du lien d’accueil reste lié aux paramètres du site.
- Ajout de `pnpm admin:bootstrap:staging` pour une saisie locale interactive
  PowerShell : email, mot de passe temporaire masqué et confirmation.
  Aucune saisie secrète dans le chat, les arguments ou les fichiers ; variables
  de session effacées à la fin. Base Neon staging contrôlée avant écriture.
  Compte existant conservé et changement personnel requis à la connexion.
- Terminal interactif ouvert à la demande du propriétaire. Le dernier contrôle
  en lecture seule constatait zéro administrateur actif ; ne pas déclarer le
  compte créé avant la réussite du bootstrap. Aucun email ou mot de passe par
  défaut ajouté. La création dépend de la saisie dans ce terminal.
- Vérification logo : lint et types réussis ; build réussi après chargement
  classique des variables (le lancement avec `node --env-file` échouait dans
  les workers Next via NODE_OPTIONS). Tests axe existants : 10/10 réussis.
  Images public/admin chargées, sans débordement à 360/768/1440 px. Captures
  dans `.tools/verification/logo-*.png`. Hash du JPEG identique à l’original.
  La garde du bootstrap refuse une base non staging avant toute connexion.
  Premier essai de capture attendait aussi des images lazy hors écran ; attente
  corrigée pour les seuls logos et nouvelle recette réussie.
- Livraison staging confirmée : commit `fd3ccd3`, pipeline GitHub Actions
  `47361131347` terminée avec succès (qualité et déploiement). Le contrôle HTTP
  authentifié du domaine stable confirme la présence du nouveau logo.
  URL : https://naleta-staging.vercel.app.
- Contrôle final : zéro administrateur actif. Terminal de saisie relancé ;
  création du compte toujours en attente des informations du propriétaire.

## Icône vectorielle et bannière — 4 décembre 2026

- Le propriétaire fournit `favicon analeta.svg` et `naleta linkdin banner .jpg`
  et autorise explicitement le push et la publication sur le staging existant.
- Icône SVG conservée à l’identique dans `src/app/icon.svg`. Le composant
  `BrandLogo` l’utilise dans les en-têtes public/admin et le pied de page,
  avec le nom lisible. Ajout sur connexion et changement du mot de passe.
  Next.js expose le favicon ICO (16/32/48 px) et l’icône Apple PNG (180 px),
  conversions du même SVG via Sharp, sans nouveau dessin ni dépendance.
- Bannière originale 3385 × 1189 conservée dans `public/brand/naleta-banner.jpg`.
  Affichage entier et responsive : accueil sans contenu dans la une ; accueil
  avec articles dans la mission ; introduction de la page À propos.
  Partage Open Graph global, avec conservation des couvertures éditoriales
  quand présentes et bannière comme image de repli. Carte Twitter grand format.
- Vérifications locales : lint, types, 82 tests unitaires et build réussis.
  Recette navigateur de l’accueil, À propos et connexion à 360/768/1440 px :
  SVG/ICO/Apple en HTTP 200, bannière sans déformation, métadonnées OG,
  aucun débordement ni violation axe WCAG A/AA. Icône admin chargée aux
  trois tailles. Captures et logs : `.tools/verification/brand-*`.
- Premier essai de recette interrompu par le contexte navigateur axe, puis
  par un sélecteur d’en-tête absent sur connexion. Contexte explicite et
  sélecteur adaptés ; icône ajoutée aux écrans d’authentification et recette
  finale intégralement réussie. Anciennes images des fixtures locales absentes
  sans rapport avec les nouveaux visuels ; aucun changement du stockage.
- SHA-256 du SVG et du JPEG identiques aux fichiers fournis. Aucune migration
  ni modification de données nécessaire. Docker app/DB existants sains.
  Pipeline distante et publication encore à confirmer dans l’entrée suivante.
- Publication confirmée : source `5a8330377c0cb54f7a64e07396eaf32ea550ea33`,
  pipeline https://github.com/shabani2/naleta/actions/runs/47380140251 réussie,
  jobs qualité et déploiement terminés. Le domaine stable sert bien le SVG,
  l’icône Apple et la bannière ; balises favicon et Open Graph vérifiées.
  SVG, JPEG et PNG Apple téléchargés depuis staging identiques aux sources.
- Incident local lors de l’interruption de l’appel de commit : référence de
  branche illisible, commit retrouvé dans le reflog et objet vérifié avant
  restauration de cette seule référence. Aucun fichier ni historique réécrit,
  aucun push forcé. L’option curl `--output` est refusée par la CLI installée ;
  vérification binaire réalisée par lecture directe de sa sortie Node.js.

## Nettoyage des environnements Docker — 4 décembre 2026

- Demande explicite du propriétaire de conserver uniquement l’environnement
  Naleta utilisé. Trois environnements étaient démarrés : développement sur
  3001, recette M6 sur 3102 et restauration M6 sur 3103. Une base de test
  arrêtée était également présente.
- Suppression des projets temporaires `naleta-story-m6-smoke`,
  `naleta-story-restore-m6` et `naleta-story-tests` : sept conteneurs et leurs
  trois réseaux. Identités, labels de projet, dossier de travail et absence
  de volumes partagés avec le projet principal contrôlés avant suppression.
  Commandes : `docker inspect`, `docker stop`, `docker rm`, `docker network rm`.
- Seul projet Naleta restant : `naleta-story`, avec `naleta-story-app-1`
  sur 3001 et `naleta-story-db-1` sur 5433, tous deux sains. La base est une
  dépendance nécessaire de l’application ; aucun regroupement artificiel
  des deux services dans un conteneur unique.
- Les 19 volumes Docker sont conservés, y compris ceux des anciennes recettes.
  L’application principale et sa DB n’ont pas été redémarrées. Les 13 conteneurs
  des autres projets conservent leurs identifiants, états et dates de démarrage.
- Contrôles après nettoyage : santé SQL/stockage, accueil et recherche sur 3001
  répondent HTTP 200 ; inventaire Docker sans autre projet Naleta. Rapports
  locaux sans secrets : `.tools/verification/docker-cleanup-before.json` et
  `.tools/verification/docker-cleanup-after.json`.
- Aucun changement de code, dépendance ou migration. Lint, compilation et suites
  applicatives non relancés pour cette opération d’exploitation. Guide complété
  pour retirer les environnements temporaires après les recettes.

## Nettoyage des images Docker — 6 décembre 2026

- Demande explicite du propriétaire de supprimer les images redondantes.
  Inventaire réel du contexte `desktop-linux` : 22 images distinctes,
  24 entrées avec leurs étiquettes, six conteneurs Mavuno et 19 volumes.
  Contrairement au dernier état du 4 décembre, aucun conteneur Naleta n’est
  présent au début de cette intervention. Aucun redémarrage n’est effectué.
- Suppression ciblée de cinq images sans référence par un conteneur, arrêté
  ou actif : anciennes images app/migrate des recettes M6 et restauration
  (`698576a0bfea`, `434f3ad987e9`), image `naleta-m6-migrate:receipt`
  (`fe2a2629a08f`), ancienne image Naleta sans étiquette (`f446726a3960`)
  et `public.ecr.aws/supabase/mailpit:v1.22.3` (`f7f7c31de4de`).
  Mailpit reste disponible via l’image utilisée par Mavuno.
- Les deux références smoke/restore de chaque image M6 partageaient le même
  identifiant : elles représentaient des alias, pas deux copies physiques.
  Leurs références sont toutes retirées. Une seule image applicative Naleta
  reste présente : `naleta-story-app:latest` (`21e80d7d3777`). PostgreSQL
  et Node sont conservés comme dépendances du Compose et du Dockerfile.
- Les deux versions Redis sont utilisées par les services distincts `redis`
  et `redis-cache` de Mavuno ; elles restent en place. Les variantes PostgreSQL
  standard, PostGIS et Supabase ne sont pas considérées comme interchangeables.
  Les autres composants Supabase ont des fonctions distinctes et sont conservés.
- Commandes : `docker image ls -a`, `docker image inspect`,
  `docker container inspect`, puis `docker image rm --no-prune` sur les seules
  références vérifiées. Aucune suppression forcée, aucun prune global,
  aucune suppression de conteneur, réseau, volume ou cache de construction.
- Vérification finale réussie : 17 images et 17 entrées ; seules les cinq images
  ciblées ont disparu. Identifiants, images, états, santé et dates de démarrage
  des six conteneurs identiques ; les 19 volumes sont conservés.
  `docker system df` compte 20,36 Go dans la catégorie images après 21,67 Go.
  Des couches restent dans le cache de construction : ce relevé ne prouve pas
  un gain physique équivalent sur le disque Windows.
- Le premier appel a supprimé l’image app de recette, puis échoué lors de
  l’écriture du journal PowerShell (`Tee-Object -LiteralPath -Append`).
  Reprise après inventaire réel avec `Add-Content`, sans forcer de suppression.
  Rapports sans secrets dans `.tools/verification/` :
  `docker-images-cleanup-before-2026-12-06.json`,
  `docker-images-cleanup-after-2026-12-06.json` et journal des suppressions.
- Aucun changement applicatif, dépendance ou migration. Lint, build et tests
  applicatifs non relancés ; smoke HTTP Docker Naleta non exécuté puisque ses
  conteneurs étaient déjà absents. Les modifications de formulaires présentes
  avant cette opération restent préservées. Aucun module suivant lancé.

## Démarrage local Docker — 6 décembre 2026

- Démarrage demandé par le propriétaire. Le port 3001 est déjà utilisé par
  une autre application Node ; le port 3000 est également occupé. Aucun de
  ces processus n’est arrêté. Naleta utilise désormais **http://localhost:3002**.
  `APP_PORT`, `APP_URL` et `AUTH_URL` sont actualisés dans le seul `.env` local.
- Conteneurs `naleta-story-app-1` et `naleta-story-db-1` créés avec les images
  existantes, sans build. Volumes `naleta-story_pg_data` et
  `naleta-story_media_data` réutilisés ; aucun seed ni compte créé.
  Les dépendances du volume applicatif sont synchronisées avec le lockfile
  via `pnpm install --frozen-lockfile`, puis le client Prisma est régénéré.
- `docker compose up -d --no-build --wait --wait-timeout 120 app` : réussi.
  App saine sur `127.0.0.1:3002`, PostgreSQL sain sur `127.0.0.1:5433`.
  `prisma migrate status` : huit migrations, schéma à jour ; aucune migration
  à appliquer au démarrage. Avertissements OpenSSL et pg déjà connus,
  sans échec des commandes ou des contrôles HTTP.
- Smoke HTTP : santé SQL/stockage, accueil, recherche et connexion répondent
  HTTP 200 sur 3002. Rapport sans secrets :
  `.tools/verification/docker-startup-http-2026-12-06.json`.
  Les six conteneurs Mavuno gardent leurs identifiants, images, états et dates
  de démarrage. Une seule image applicative Naleta reste présente, identifiant
  `21e80d7d3777` ; aucune nouvelle image construite.
- Aucun changement de code ou de dépendance déclarée. Suites applicatives,
  lint et build non relancés pour ce démarrage ; vérifications Docker,
  migrations et HTTP uniquement. Aucun module supplémentaire lancé.

## Simulation concrète du module 1 — 6 décembre 2026

- Demande propriétaire : dix cas par point du module 1, contenus concrets sans
  les libellés « démo » ou « test », illustrations si nécessaires et création
  d’un compte administrateur local avec un minimum de huit caractères.
  La simulation reste sur Docker local, http://localhost:3002 ; aucune donnée
  de cette session n’est envoyée au staging. Aucun identifiant ni secret de
  connexion n’est ajouté aux sources, seeds ou fichiers versionnés.
- Règle commune : 8 à 128 caractères pour création, réinitialisation,
  changement personnel et bootstrap. Constantes dans `src/lib/password-policy.ts`,
  validation serveur, attribut HTML et aide du formulaire cohérents. Bootstrap
  staging et guides actualisés. La connexion continue d’accepter les secrets
  existants ; hachage scrypt, quotas, sessions et permissions conservés.
- Compte administrateur choisi créé uniquement dans la base locale, actif pour
  la session. Les deux comptes auxiliaires générés pour les parcours de rôle
  et de changement du mot de passe sont désactivés et leurs sessions révoquées.
  Un compte rédacteur a changé son secret pour huit caractères et s’est reconnecté
  depuis l’interface réelle. Les valeurs des secrets ne figurent pas dans ce journal.
- Dix rubriques et dix récits publiés : artisanat, jardinage, transmission,
  numérique, lecture, récoltes, mobilité, musique, compost et mémoire du quartier.
  Création et publication via les services métier réels, validation et audit.
  Trois illustrations originales générées par imagegen, copiées dans
  `.tools/session-m1/illustrations/`, puis dix médias normalisés dans le stockage
  local. Crédit visible indiquant la génération par IA ; chaque récit précise
  qu’il s’agit d’une scène imaginée, sans revendiquer une enquête ou un témoignage réel.
- Écart trouvé puis corrigé : le champ de mise en avant était enregistré mais
  ignoré par l’accueil. La une sélectionne désormais une publication marquée,
  avec repli sur la plus récente, sans dupliquer l’article dans les autres blocs.
  Le navigateur confirme le titre choisi et l’absence de doublon.
- Parcours supplémentaire dans l’éditeur : retrait, HTTP 404 anonyme,
  réouverture, aperçu privé, enregistrement du corps et des réglages de couverture,
  relecture et republication. Le récit reste finalement publié. Captures de
  l’éditeur à 360/768/1440 px, sans débordement horizontal.
- Résultats : dix cas site public, dix connexion, dix rédaction, dix circuit
  éditorial, dix administration et dix socle technique. Les détails distinguent
  les cas navigateur, services métier et outillage. Les cas de refus restent
  des réussites lorsque l’application refuse bien l’action non autorisée.
- Lint et TypeScript réussis après la correction de la une ; 89 vérifications
  unitaires, 22 intégrations générales et 8 intégrations administration réussies.
  Intégrations sur bases temporaires isolées, retirées après exécution.
  Build final de production Webpack réussi dans une copie du projet dans `/tmp`,
  sans construire une nouvelle image ni remplacer le serveur de développement.
- Navigateur Edge : dix pages de récit et leurs images consultées ; identité des
  pages, filtres, partage par repli presse-papiers, erreurs de connexion, rôles,
  sitemap et HTTP 404 contrôlés. Aucune exception de page relevée. Contrôles
  axe du détail article à 360/768/1440 : zéro violation WCAG A/AA sur le périmètre
  automatisé. Accueil, liste et connexion sans débordement à ces trois largeurs.
  Partage natif du système et Safari/iOS non vérifiés.
- Réserve technique : les huit migrations sont appliquées mais `prisma migrate
  diff --exit-code` renvoie 2 sur la clé étrangère `MediaUpload.uploaderId`.
  La migration 0008 omet ON UPDATE (NO ACTION PostgreSQL), tandis que Prisma
  attend son comportement implicite. Ce point préexistant du stockage distant
  reste inchangé ; ne pas présenter la cohérence du schéma comme entièrement acquise.
- Docker : la reprise a trouvé une erreur Turbopack sur le nouveau fichier de
  politique du mot de passe, puis des rechargements répétés bloquant les formulaires.
  `compose.yaml` utilise désormais `pnpm dev --webpack` en local. La documentation
  Next installée confirme cette option. Serveur et DB de nouveau sains.
- Redémarrage des seuls services Naleta : les empreintes SHA-256 des dix récits
  et des dix images restent identiques ; les six conteneurs Mavuno restent inchangés.
  Données et médias conservés. Aucun volume supprimé et une seule image applicative
  Naleta conservée. Avertissements OpenSSL, pg et image LCP consignés, sans exception
  navigateur ; aucune optimisation de performance revendiquée sur le serveur dev.
- Les premiers échecs de pilotage ont été conservés : alerte Next vide sélectionnée
  au lieu de l’alerte du formulaire, menu du compte non ouvert, deux boutons de
  partage présents, formulaire de recherche global confondu avec un formulaire de
  contact. Les sélecteurs ont été ajustés et les cas concernés relancés avec succès.
  Deux essais de build isolé ont échoué sur la limite de racine Turbopack puis
  l’oubli des fixtures importées ; copie complétée et build final réussi, sans
  désactiver de vérification TypeScript.
- Preuves détaillées hors du dépôt : dossier d’artefacts `naleta-m1` de cette
  conversation (rapports JSON/Markdown, captures, prompts d’images et journaux).
  Les modifications de formulaires déjà présentes avant cette session sont
  préservées. Aucun commit, push ou déploiement externe. M1 reste à vérifier
  par le propriétaire ; aucune validation client déduite et aucun module suivant lancé.

### Bilan consolidé de la simulation M1

- Rapport final : **60 cas exécutés, 59 conformes et une réserve de schéma (F06)**.
  Dix cas distincts dans chacun des six groupes ; aucun échec fonctionnel restant.
- Après redémarrage : santé, accueil, histoires, détail et connexion en HTTP 200.
  Les dix récits et dix couvertures gardent leurs empreintes ; app/DB saines.
- Rapport détaillé de cette conversation : `naleta-m1/rapport-module-1.md`,
  avec résultat JSON, preuves de persistance et captures ; conservé hors du dépôt.

## Simulation M2 — 6 et 7 décembre 2026

- Périmètre demandé : dix cas pour chacun des six points du module Portraits.
  Soixante cas distincts : fiches, rubrique publique, liaisons avec les histoires,
  gestion éditoriale, visibilité sur le site et confidentialité. La recette
  technique ne constitue pas une validation du propriétaire.
- Dix portraits publiés dans la base locale, dix illustrations originales générées
  et dix liaisons avec les histoires M1. Métiers et situations variés : numérique,
  réparation, culture, lecture, musique, céramique, solaire, formation, mémoire
  et couture. Cas sans réalisation, sans localisation et avec un long nom inclus.
  Personnages imaginés, mention explicite dans les récits et crédits IA visibles.
  Aucun contenu de repli ni compte par défaut ajouté en production.
- Régression trouvée et corrigée : le défaut de liste vide du schéma effaçait les
  réalisations lors d’une modification partielle. L’omission conserve désormais
  les données ; `[]` reste une suppression explicite. Vérifications unitaires
  et PostgreSQL ajoutées pour reproduire ce cas.
- Suppression d’un brouillon référencé refusée sans effacer silencieusement les
  liaisons. Contrôle et suppression transactionnels avec verrouillage de ligne ;
  scénario d’intégration : refus, conservation du lien, déliaison puis suppression.
- Accueil : priorité aux portraits mis en avant, sans doublon. Liste : dernière
  page rechargée pour une pagination hors limites, indication pour filtre inconnu
  et état vide plus direct. Crédit photo lisible, statuts des histoires liées en
  français et action « Envoyer en relecture ».
- Services métier et PostgreSQL réels pour 37 cas ; navigateur Edge/Playwright
  pour 21 cas ; persistance et outillage pour deux cas. Les refus attendus sont
  contrôlés : droits rédacteur/admin, autorisation de publication, contenus
  privés, médias privés, lien non publié, version périmée et injection inerte.
  Aucun mock de stockage, base ou permissions pour ces parcours.
- Éditeur utilisé avec des sessions rédacteur et administrateur : retrait,
  réouverture, aperçu, enregistrement du récit, réglages, liaisons et republication.
  Vérification supplémentaire après les derniers libellés. Compte auxiliaire
  désactivé et portrait privé créé pour les contrôles supprimé à la fin.
- Lint et TypeScript réussis après les derniers changements ; 90 cas unitaires
  dans 14 fichiers, 22 intégrations générales et 8 administration réussis sur
  bases temporaires isolées. Build final `pnpm build --webpack` réussi dans une
  copie isolée du conteneur, sans créer une nouvelle image applicative.
- Huit migrations appliquées. Contrôle SQL ciblé : migration M2 présente, trois
  clés étrangères de Portrait, deux clés étrangères et clé primaire composée
  d’ArticlePortrait, index de recherche Portrait présent. La réserve préexistante
  M1 sur `MediaUpload.uploaderId` reste inchangée ; aucun diff global vide revendiqué.
- Rendu liste, détail et éditeur vérifié à 360/768/1440 px, images chargées et
  sans débordement horizontal. Six analyses axe sur liste et détail : zéro
  violation A/AA sur le périmètre automatisé. Aucune exception de page relevée.
  Safari/iOS natif et performances de production non vérifiés.
- Reprises documentées : les premières captures précédaient les images chargées ;
  les dix images ont ensuite été décodées et les captures refaites. L’état vide
  est un paragraphe, pas un titre. Le panneau mobile a pour nom accessible
  « Navigation » via aria-labelledby ; correction du sélecteur et reprise tactile
  après disponibilité du gestionnaire React. Ouverture, navigation et fermeture
  confirmées. Les tentatives initiales restent dans les journaux.
- Commandes de reprise : `docker compose restart app db`, puis
  `docker compose up -d --no-build --wait --wait-timeout 120 app`. Comparaison
  des contenus, liaisons et fichiers par SHA-256 avant/après ; aucun volume
  supprimé et aucun autre projet redémarré.
- Fichiers M2 modifiés : schémas et service portraits, accueil, liste/détail
  publics, éditeur admin, vérifications unitaires/intégration/E2E portraits et
  journaux du projet. Aucune dépendance ni migration ajoutée. Modifications
  préexistantes des autres formulaires conservées ; aucun module suivant lancé.
- Artefacts hors dépôt :
  `C:/Users/bernard/.codex/visualizations/2026/12/06/01a24cda-c21e-79c1-88f3-85b455613392/naleta-m2/`.
  Rapports JSON/Markdown, résultats par cas, commandes, captures, prompts exacts
  et preuves de persistance y sont conservés. Originaux locaux dans
  `.tools/session-m2/illustrations/`. Aucun secret ajouté aux sources ou rapports.
- Vérification manuelle : ouvrir `/portraits`, filtrer puis lire Amani, Samuel
  et Patrick ; suivre une histoire liée. Dans l’administration, modifier un
  autre champ, vérifier les réalisations conservées, envoyer en relecture et
  republier. Adresse locale : `http://localhost:3002`.
- Bilan final : **60 cas exécutés, 60 conformes après correction et reprise**,
  avec dix cas par groupe. Les empreintes avant/après redémarrage sont identiques,
  les dix histoires M1 sont conservées, les comptes auxiliaires sont désactivés
  et les autres conteneurs restent inchangés. App et DB saines, six routes en
  HTTP 200, une seule image applicative Naleta et volumes conservés.
- Rapport final : `naleta-m2/rapport-module-2.md` et résultat JSON correspondant
  dans le dossier d’artefacts ci-dessus. Le module reste soumis à la revue du
  propriétaire ; aucun commit, push ou déploiement distant effectué.

## Simulation M3 — 7 décembre 2026

- Instruction propriétaire : traiter chacun des six points du module Multimédia
  avec dix cas concrets et préparer les images et liens vidéo nécessaires.
  Périmètre : bibliothèque, images de récit, fiches vidéo, circuit éditorial,
  consultation publique et sécurité/conservation. Pas de module suivant engagé.
- Dix miniatures originales générées avec imagegen, copiées dans
  `.tools/session-m3/illustrations/`, puis normalisées par le stockage réel.
  Dix vidéos externes de TV5MONDE, Expertise France, FRANCE 24, Muziekpublique,
  Mongabay, DW Afrique et Last Dreams Production, sans copie ni réhébergement.
  Sources indiquées dans les fiches ; crédits distinguant l’illustration générée
  du reportage. Aucun verbatim, durée ou transcription non vérifié inventé.
- Les dix liens répondent à oEmbed. Neuf vidéos YouTube lues effectivement dans
  Edge : progression du temps vidéo observée après action. La vidéo Vimeo reste
  soumise à une réserve de lecture : protection Cloudflare du fournisseur dans
  le navigateur automatisé. Le lien externe de repli est disponible. Ne pas
  présenter le chargement d’une iframe comme preuve de lecture effective.
- Bibliothèque : recherche du nom d’origine et non de la clé interne, pagination
  visible, dernière page rechargée hors limites et état vide selon le filtre.
  Migration additive `0009_media_filenames` appliquée localement ; noms
  facultatifs et nettoyés, aucun fichier déplacé ou renommé. Anciennes images
  toujours recherchables par description et crédit.
- Corps multipart borné avant décodage, y compris sans Content-Length ; origine
  vérifiée sur le parcours local. Quota par compte protégé contre deux envois
  concurrents. Suppression sous verrou de ligne, contrôle des cinq références,
  conflit rendu au lieu d’une exception en cas de suppression concurrente.
  Procédure de reprise fichier précisée dans `11-EXPLOITATION.md`.
- La visibilité d’une image utilise une seule requête SQL pour les couvertures,
  miniatures et deux types de relation de récit. Les fichiers restent servis
  `private, no-store`. Cela retire les cinq requêtes concurrentes par image
  qui pouvaient saturer le pool pendant les parcours riches en médias.
- Correction des images dans les deux éditeurs : l’aperçu dérive de l’assetId,
  et la source null sérialisée par TipTap est traitée comme absente. Une source
  externe reste rejetée ; le contrôle serveur exige toujours assetId et alt.
  La requête réelle a révélé un second défaut : les attributs ProseMirror sans
  prototype devenaient des références temporaires React (`$T`). Les trois
  éditeurs convertissent le document en objets JSON ordinaires avant l’action
  serveur. Deux régressions vérifient ce passage et le refus des liens dangereux.
- Vidéos : miniature avant chargement du lecteur, mise en avant respectée à
  l’accueil, pagination hors limites et filtre inconnu corrigés, statuts liés
  traduits et action « Envoyer en relecture ». Métadonnées VideoObject complétées.
  La miniature reste facultative selon D20 ; si elle existe, son alt est requis.
  L’exigence contraire de la première recette a été annulée et reprise.
- Noms accessibles du logo, cartes et bouton lecture alignés sur les textes
  visibles. Les fiches vidéo et éditeurs ne transforment plus une erreur SQL
  en faux 404. Les éditeurs gardent requireStaff et réutilisent son utilisateur
  vérifié, sans lecture de session supplémentaire dans la même page.
- Vérifications de code finales : lint, TypeScript et build Webpack réussis ;
  98 cas unitaires dans 16 fichiers ; 28 intégrations générales et huit
  administration sur bases temporaires isolées, retirées après exécution.
  Trois vérifications S3 réelles réussies sur MinIO temporaire avec tmpfs ;
  service retiré, image existante réutilisée, aucun volume ajouté. Inclut la
  conservation du nom d’origine après finalisation du téléversement distant.
- Neuf migrations appliquées. Contrôle SQL ciblé : trois clés étrangères Video,
  quatre clés composées et huit clés étrangères de relation, deux colonnes
  de nom facultatives. La réserve globale M1 sur `MediaUpload.uploaderId`
  reste inchangée ; aucune absence globale de dérive revendiquée.
- Reprises conservées : cache de développement incohérent après recompilation,
  build interrompu par un redémarrage puis relancé, type de tableau d’octets
  corrigé, formulaires attendus avant saisie, sélecteurs et captures repris.
  Les échecs observés ont aussi révélé les défauts d’aperçu et de sauvegarde
  des images de bibliothèque. Aucun test désactivé pour masquer ces erreurs.
- Artefacts hors dépôt :
  `C:/Users/bernard/.codex/visualizations/2026/12/06/01a24cda-c21e-79c1-88f3-85b455613392/naleta-m3/`.
  Rapports par cas, liens vérifiés, lectures observées, prompts exacts, captures
  et journaux de compilation y sont conservés. Adresse : `http://localhost:3002`.
- Reprise finale des éditeurs confirmée : image insérée dans l’article et le
  portrait, enregistrée, relue après rechargement et visible dans l’aperçu.
  Vidéo : création via formulaire, retrait/réouverture, droits d’un rédacteur
  réel, description, réglages, liaisons, relecture et republication. Aucune
  exception de page durant cette reprise ; compte auxiliaire désactivé.
- Six analyses axe finales sur liste/détail à 360/768/1440 : zéro violation
  A/AA automatisée. Images décodées, clavier et navigation mobile vérifiés.
  Contrôle supplémentaire des fichiers : 25 010 001 pixels refusés, EXIF retiré,
  nom de fichier sans répertoire et clé opaque ; seul cadre temporaire supprimé.
- Nettoyage ciblé des éléments de recette terminé avant la reprise Docker :
  dix articles, dix portraits, dix vidéos et trente images. Textes des modules
  précédents identiques ; aucun compte rédacteur auxiliaire actif. Les dix
  illustrations M3 et les dix vidéos publiées restent disponibles.
- Bilan final : **60 cas exécutés, 59 conformes et une réserve fournisseur
  (E03, lecture Vimeo)**. Dix cas distincts dans chacun des six groupes ;
  neuf lectures YouTube effectives et repli Vimeo contrôlé. Ne pas déclarer
  le module entièrement validé ni déduire une validation du propriétaire.
- Après redémarrage des seuls app/DB Naleta : empreintes des contenus, des
  relations et des trente images identiques ; dix articles M1 et dix portraits
  M2 conservés ; aucun compte auxiliaire actif. Volumes et autres conteneurs
  inchangés, une seule image applicative Naleta. Sept routes en HTTP 200.
- Rapport détaillé : `naleta-m3/rapport-module-3.md` et JSON correspondant dans
  le dossier d’artefacts ci-dessus. Vérification manuelle : ouvrir `/videos`,
  filtrer, charger un lecteur puis lancer sa lecture ; essayer le lien Vimeo
  externe dans un navigateur habituel. Dans `/admin/medias`, rechercher un
  nom, changer de page et vérifier le refus de suppression d’une image utilisée.
  Dans un brouillon, insérer une image, enregistrer et rouvrir le récit.
- Aucun commit, push, déploiement distant ou module 4 effectué. La réserve de
  lecture externe et la réserve globale de schéma M1 restent documentées.
- Captures finales de l’éditeur refaites après initialisation de TipTap et
  chargement de la miniature : description visible à 360/768/1440, sans
  débordement ni exception de page. Session Auth.js existante utilisée pour
  ces captures ; les formulaires de connexion avaient déjà été exercés.

## Simulation M4 — 7 décembre 2026

- Demande : dix cas concrets pour chacun des six volets Contributions.
  Bilan : 60 cas distincts, 58 conformes et deux réserves, détaillés hors dépôt
  dans le rapport de cette session. Aucune validation propriétaire déduite.
- Dix récits aux titres éditoriaux concrets, personnages imaginés et mention
  explicite dans le texte ; adresses réservées example.invalid. Cinq conversions
  article et cinq portrait. Deux publications avec illustrations originales IA,
  couture à Limete et Célestine à Kananga ; huit autres contenus en brouillon.
- Trois corrections : pagination hors limites ramenée à la dernière page,
  filtre de statut inconnu signalé, messages de rectification visibles hors
  du panneau repliable. Régressions ajoutées en intégration et E2E.
- Lint et types réussis ; 102 unitaires, 30 intégrations générales et huit
  administration sur bases temporaires isolées ensuite supprimées. Nouvelle
  régression pagination/filtre réussie sur desktop et mobile. Build Webpack
  réussi dans une copie isolée ; la dernière modification du panneau de contact
  est postérieure à cette copie et n'est pas couverte par ce build.
- Responsive formulaire/dossier à 360/768/1440 sans débordement ; quatre analyses
  axe sans violation A/AA automatisée. Deux pages publiées et images consultées.
  Des reprises ont été nécessaires : sélecteurs, skeleton, activation React,
  délais de compilation et erreur Manifest file is empty. Cache régénéré puis
  app/DB redémarrées. L'erreur et les tentatives restent dans les preuves.
- Persistance : empreintes des récits, relations, dossiers et 32 images identiques
  après redémarrage Naleta. Dix articles, dix portraits et dix vidéos précédents
  inchangés. Aucun volume supprimé. Neuf dossiers auxiliaires de sécurité retirés
  par leurs identifiants exacts ; dix dossiers principaux conservés. Deux comptes
  temporaires désactivés, sessions révoquées.
- Réserve C10 : messages et routage vérifiés, sans envoi. Réception SMTP réelle,
  SPF/DKIM/DMARC et boîte du fournisseur non vérifiés. MAIL_ENABLED=false.
- Réserve F09 : rectification et archivage observés ; confirmation d'effacement
  non observée dans le navigateur. Ne pas déclarer ce parcours UI conforme.
- Le build isolé signale 27 fichiers hors outputFileTracingRoot du fait des
  dépendances liées ; bundle standalone de cette copie non validé. Réserve globale
  de schéma MediaUpload.uploaderId inchangée. Safari/iOS et performances non vérifiés.
- Artefacts : C:/Users/bernard/.codex/visualizations/2026/12/07/01a24fe6-f280-7181-ba78-e45215f91777/naleta-m4/
  rapport-module-4.md, resultats-module-4.json, récits, scripts, captures et prompts.
  Images source : .tools/session-m4/illustrations/. Aucun push, déploiement ou M5.
- Vérification manuelle : /apporter-mon-histoire ; /admin/contributions ; ouvrir
  un dossier, rectifier puis archiver. Reprendre F09 sur un dossier imaginé dédié.
  Application locale : http://localhost:3002. M4 reste soumis au propriétaire.


## Suite de la revue de staging

- Les suppressions article, portrait et vidéo vérifient statut, version et liaisons dans une transaction verrouillée ; les liaisons sont à retirer avant suppression.
- La connexion n’utilise plus l’IP du formulaire, et le quota est réservé avant la vérification du mot de passe. Les tentatives expirées et les tickets d’upload ont une commande de purge par lots.
- Pagination des listes publiques cohérente, description de rubrique effaçable, sitemap parcouru par lots et accueil sans comptages inutiles.
- Notifications persistées dans la transaction. Reprise disponible via le guide d’exploitation ; aucune planification externe installée. Les migrations 0010–0011 sont additives.
- À traiter séparément après mesure en préproduction : variantes d’images, budget de recherche, procédure vérifiée de restauration et de retour d’alias, politique de scan des dépendances.

## M2 — Coordonnées publiques facultatives
- Ajout sollicité sur les portraits : liens vers les réseaux, site web, canal libre, téléphone, e-mail et adresse professionnelle. L’affichage public est limité à la fiche, avec icônes et accord de diffusion explicite. Aucun remplissage automatique des portraits existants.
- Gestion séparée via « Coordonnées publiques » dans la fiche admin : possibilité de retirer l’affichage sans dépublier. Migration additive `0013_portrait_public_contact`. Contrôles unitaires, intégration PostgreSQL et navigateur ajoutés dans les suites existantes.


## Traduction éditoriale FR/EN/SW — 8 décembre 2026

- Périmètre explicitement demandé : implémentation Cloudflare Workers AI Free dans la PR 16 existante, sans fusion ni configuration d’hébergement lors de cette reprise.
- Une fiche source, URL stable, langue de création et sélecteur persistant déjà présents. Modèle fixe @cf/meta/m2m100-1.2b, cache serveur par texte/paire de langues et retour à l’original.
- Complément : traduction de la description vidéo, liste fermée des champs transmis, configuration désactivée par défaut dans .env.example et régressions simulées du cache, des six sens et du repli.
- Contrôle verify réussi sur 0253087 avant modification. Vérifications du nouveau commit à exécuter par GitHub Actions ; aucun résultat nouveau présumé ici. Aucun test local ni smoke Docker exécuté : travail demandé directement sur GitHub.
- Activation réelle, forfait du compte et qualité kiswahili non vérifiés. Interface complète, recherche multilingue et autres contenus hors lot. Aucune validation propriétaire déduite.
