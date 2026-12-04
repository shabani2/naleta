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
