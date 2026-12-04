# Registre des décisions et hypothèses

## Décisions staging — 4 décembre 2026

- Complément d’activation : secrets R2 non exportables sur Vercel ; contrôle
  de portée par API dans le runner, validation source locale avant migration,
  build du candidat sur Vercel. La santé vérifie SQL et R2 sans détails sensibles.
- Initialisation technique statique du projet Vercel pour satisfaire son premier
  déploiement Production obligatoire ; sans données, secrets ni alias. La cible
  des déploiements applicatifs demeure Preview, production métier sur futur VPS.
- Bascule de domaine par API avec le jeton limité au projet, après contrôle
  du SHA, de la branche et de l’état du candidat ; smoke après bascule également.

- Demande explicite propriétaire : Vercel + Neon pour le staging, R2 pour les
  fichiers, production ultérieure sur VPS. Noms `naleta-staging`, création des
  composants absents autorisée. Le monolithe Next.js reste inchangé dans son
  organisation ; Prisma est l’accès SQL, sans nouvelle API autonome.
- DB, branche, rôles, bucket et secrets distincts de la future production.
  Région Vercel Francfort et Neon aws-eu-central-1 ; R2 WEUR privé.
- Upload navigateur direct vers quarantaine privée R2 pour éviter le passage
  du fichier brut dans une requête Vercel. Ticket court, borné, lié au compte
  et à sa version de session ; finalisation atomique à usage unique.
- Formats actuels JPEG/PNG/WebP préservés, sans ajout de documents bureautiques.
  Fichier final normalisé limité à 4 000 000 octets en S3 pour la livraison par
  fonction Vercel. Accès média contrôlé et sans cache durable pour les retraits.
- GitHub Actions porte la livraison staging. Aucun `--prod` ; candidat vérifié
  avant alias stable. Migrations additives avant activation, sans retour SQL
  destructif automatique. Les builds ne reçoivent pas l’URL propriétaire DB.
- Aucun bootstrap admin ni seed de démonstration automatique sur Neon. Aucun
  VPS, pipeline de production, offre payante additionnelle ou texte légal créé.

## Mise à jour technique — 2026-12-02/03, module 5

- Demande explicite du propriétaire de poursuivre M5 après livraison M4. Les
  validations propriétaire antérieures restent non renseignées ; aucune validation
  client n’est inventée. M6 reste hors de cette intervention.
- Recherche PostgreSQL uniquement, sans service externe ni nouvelle dépendance.
  `unaccent` + dictionnaire français, requêtes `websearch_to_tsquery` liées par
  paramètres Prisma. Poids titre/nom A, résumé/profession B, corps/transcription C.
- Deux migrations additives : 0005 configuration et fonction, 0006 vecteurs
  persistés avec triggers transactionnels et index GIN. Le premier benchmark
  recalculant les vecteurs en lecture a expiré ; 0006 supprime ce recalcul.
  Le type Prisma `Unsupported("tsvector")` conserve les index et les défauts.
  Les triggers et dictionnaires restent documentés dans les migrations SQL.
- Aucun index des contributions ou comptes. Les vecteurs des contenus non
  publiés sont vides ; chaque lecture vérifie aussi la date de publication.
  Recherche et recommandations dynamiques, sans cache à invalider.
- Une rubrique active est nécessaire pour le filtre. Les contenus historiques
  d’une rubrique désactivée restent accessibles sans ce filtre, comme avant M5.
- Province exacte : seuls les portraits renseignés peuvent correspondre. Une
  combinaison avec un autre type retourne zéro résultat, avec une explication UI.
- Canonicalisation par redirection, 12 résultats/page, limite de service 50,
  ordre stable score/date/type/id, recherche `noindex, follow`, sans tracking.
- L’alias `/innovations` redirige vers une rubrique active existante ; aucune
  nouvelle entité métier ni page indexable dupliquée n’est créée.
- Recommandations unifiées, quatre maximum : relations explicites publiques
  d’abord, puis récents de même rubrique ; source privée = aucune recommandation.
- Recette et mesures : `docs/09-RECETTE-M5.md` et
  `docs/verification/m5-search-performance.json`. Les mesures locales ne sont
  ni une garantie de production ni une validation propriétaire.

## Mise à jour technique — 2026-12-02, module 4

- Le propriétaire a autorisé la finalisation de M4 après inspection. Aucune
  validation propriétaire de M1–M4 n’est déduite de cette autorisation.
- Consentement M4 version `v2` : accord de traitement distinct de l’attestation
  de droits, tous deux non précochés et vérifiés côté serveur. Le texte reste à
  approuver avant ouverture publique ; aucune durée légale n’est inventée.
- Quota de cinq nouvelles propositions/heure : contrôle et écriture dans une
  transaction verrouillée par origine. Sans proxy approuvé, quota partagé ;
  aucun `X-Forwarded-For` accepté. `CONTRIBUTION_TRUST_PROXY` active uniquement
  `X-Real-IP`, à écraser par le reverse proxy et à protéger contre l’accès direct.
- Rectification des coordonnées et effacement du dossier privé archivé réservés
  aux admins, avec version optimiste, confirmation et audit sans coordonnées.
  La trace de traitement et la relation éditoriale sont conservées ; les contenus
  publiés et les sauvegardes demandent une procédure distincte.
- Le nom public d’un portrait doit être choisi explicitement lors de la conversion.
  Aucun repli sur l’identité privée du contributeur.
- Le contrôle de collision des slugs de conversion renvoie désormais l’existence
  du slug, conformément au contrat de `uniqueSlug`. Le prédicat inversé créait
  auparavant jusqu’à 999 requêtes inutiles et pouvait expirer la transaction.
  Une assertion d’intégration vérifie le slug canonique attendu.
- Le filtre de dates porte sur les journées UTC, borne finale incluse.
- Les tests utilisent un Compose et un volume distincts, une base préfixée
  `naleta_test` et des comptes de démonstration configurés hors Git.
- ESLint épinglé à 9.39.5 pour respecter les peer dependencies des plugins du
  preset Next installé. Pas de changement de major de Next, React ou Prisma.
- Corrections du socle nécessaires à la recette : état des actions React typé,
  options TipTap/Sharp compatibles, relation Prisma inverse des catégories,
  mises à jour Prisma scalaires avec verrou de version, configuration Vitest,
  chargement local des variables Prisma et convention Next `proxy.ts`.

## Contraintes exprimées par le propriétaire
Six modules séquentiels; PostgreSQL dans Docker local; application conteneurisée; port hôte différent de 3000; front-end moderne et ergonomique utilisant shadcn/ui. Source client : mission et vision éditoriale, portraits, vidéos, récits et participation.

## Choix de conception proposés (à confirmer)
| ID | Décision | Justification / conséquence |
|---|---|---|
| D01 | Next.js full stack modulaire, pnpm, Prisma v7/PostgreSQL 17 | Simplicité; pas de service API séparé |
| D02 | 3001 app et 5433 DB, configurables, localhost seulement | Isolation des autres projets; disponibilité non vérifiée |
| D03 | French-first, thème clair éditorial et accents bleu/orange | Source graphique partielle; charte officielle à obtenir |
| D04 | Contribution sans compte, pas de commentaires | Moins de friction et de modération; consentement obligatoire |
| D05 | EDITOR et ADMIN; validation admin obligatoire | Contrôle éditorial; pas de publication directe |
| D06 | Volume local images; vidéos externes YouTube/Vimeo | Économie et simplicité; stockage objet si déploiement multi-instance |
| D07 | PostgreSQL full-text search | Pas d'infrastructure de recherche supplémentaire |
| D08 | Pas de newsletter, publicité, paiement, analytics visiteurs, traduction ni email automatique | Hors MVP; réévaluer avec client |
| D09 | Slugs stables, retrait avant modification d'un publié | Préserve la validation; courte indisponibilité pendant correction, à confirmer |
| D10 | Catégories gérées par admin dès M1; innovation est une catégorie | Évite duplication de types |
| D11 | Aucun hébergement, domaine ni fournisseur payant arrêté | À choisir selon budget, disponibilité et exploitation |

## À clarifier avant production
- Logo SVG et charte officielle, typographies/droits, coordonnées publiques et réseaux sociaux réels, contenus initiaux approuvés, critères de vérification éditoriale et autorisation de publication des personnes photographiées.
- Publication par rédacteurs ou validation admin; nécessité de versions de correction sans retrait; comptes publics ou non; politique de contribution, pièces jointes, contact des contributeurs et notifications.
- Langues, catégories définitives et régions à couvrir; hébergement vidéos; partenaires et conditions de visibilité; newsletter et monétisation futures.
- Responsable du traitement, textes légaux, durée conservation (proposition contributions rejetées 180 jours), procédure retrait et suppression, droits des auteurs et mineurs, budget, hébergeur, domaine, SLA et cadence de sauvegarde.

## Journal ADR
Pour toute décision modifiée : date, demande explicite ou hypothèse, alternatives, raison, impact données/UX/sécurité, migration, validation propriétaire. Ne pas transformer une proposition en exigence client acceptée sans confirmation.

### 2026-11-30 — M3 (hypothèses d'implémentation, à valider)
- D19 : vidéos externes YouTube/Vimeo uniquement, intégration
  `youtube-nocookie` pour YouTube, click-to-load sans autoplay ni préchargement,
  aucun fetch serveur (identifiant extrait, jamais de SSRF). CSP restreinte aux
  directives frames vers les deux providers (aucun script-src ajouté, sans
  impact Next).
- D20 : images inline TipTap par `assetId` de bibliothèque + `alt` requis,
  aucune URL arbitraire (`src` doit être canonique ou absente) ; relations
  `ArticleMedia`/`PortraitMedia` maintenues en transaction ; descriptions vidéo
  sans images inline (miniature dédiée, optionnelle à la publication).
- D21 : `@tiptap/extension-image@3.35.1` (même ligne 3.35.1 que les autres
  extensions TipTap) pour l'insertion éditeur ; compatibilité exacte à
  confirmer au premier `pnpm install`/`build`.
- D22 : suppression média réservée à l'admin, refusée si référencée
  (couverture/inline/miniature, tout statut) ; fichier effacé après la ligne,
  reprise documentée (`fileRemoved: false` → nettoyer la clé orpheline après
  vérification d'absence de référence) ; filtre d'usage calculé sur 500
  médias max (requête base au-delà si besoin).

### 2026-11-29 — M1 (hypothèses d'implémentation, à valider)
- D12 : texte alternatif de couverture **obligatoire** à la publication (pas de
  justification « décorative » sans alt). Raison : a11y éditoriale. Impact : les
  anciennes photos sans alt bloquent la publication.
- D13 : mots de passe en **scrypt natif Node** (N=16384, r=8, p=1) au lieu
  d'Argon2id. Raison : zéro dépendance native (build Windows/Docker fiable).
  Impact : migration de format si Argon2 exigé plus tard.
- D14 : sessions JWT **8 h**, révocation par `sessionVersion` vérifiée en base
  à chaque accès. Impact : déconnexion à la désactivation/reset.
- D15 : `featured` modifiable par **admin uniquement**. Impact : les rédacteurs
  ne mettent pas en avant.
- D16 : limites SEO dures 120/300 (recommandations 60/160 affichées).
- D17 : clé de rate-limit login = sha256(email normalisé + IP best-effort via
  `x-forwarded-for`) ; sans proxy configuré, la part email reste la garde utile.
- D18 : livraison M1 **sans installation locale** (choix propriétaire du
  2026-11-29, option « livrer sans install ») : pas de lockfile committé, pas
  de build/tests exécutés ici. Migration 0001 rédigée à la main, à valider par
  `prisma migrate dev` (zéro dérive attendue) avant `deploy`.

## Décisions M6 — 2026-12-03

- Les comptes internes conservent les auteurs historiques. Un mot de passe créé
  ou réinitialisé est temporaire ; seul le changement personnel est permis avant
  remplacement. La vérification DB est commune aux pages, actions et médias privés.
- Les mutations de comptes partagent un advisory lock transactionnel. La protection
  du dernier ADMIN actif est testée sous concurrence. Toutes les modifications de
  compte incrémentent sessionVersion, y compris un changement de nom.
- Les paramètres sont lus en DB sans cache durable, avec mémoïsation React par
  requête. Revalidation du layout après écriture ; robots également dynamique.
  Avant premier enregistrement, valeurs d’environnement/source ; ensuite la DB
  est la source de vérité, y compris un contact volontairement vide.
- Pas de génération de textes légaux. Textes bruts échappés, affichage après
  confirmation explicite ; l’approbation humaine n’est pas une certification légale.
- Lecture d’audit sans noms/emails : identifiants, états et compteurs allowlistés.
  Le compte runtime PostgreSQL est distinct du propriétaire, sans privilèges
  administratifs ni modification de l’audit. Le propriétaire DB reste souverain.
- Tendances = premières publications par semaine UTC, retraits inclus ; aucun
  compteur de visites ou d’engagement ajouté.
- Police locale Inter/Manrope sous OFL pour construire hors réseau. L’audit npm
  impose Effect 3.22.1 via override transitif ; versions applicatives maintenues.
- Sauvegarde DB et médias en maintenance ; restauration sur cible test vide et
  distincte uniquement. RPO/RTO/rétention proposés dans le guide, à valider.
- Production préparée en Compose, sans choix d’hébergeur ni déploiement externe.

- Complément de recette M6 : métadonnées attendues avant streaming et notFound
  sur les trois détails. Le loading Histoires est limité à la liste par groupe
  de routes, pour conserver HTTP 404 sur les détails privés/absents. Compromis
  explicite : attendre les métadonnées avant le premier envoi HTML.

## Logo et premier compte — 4 décembre 2026

- Instruction explicite du propriétaire : utiliser le JPEG fourni comme logo.
  Original conservé, cadrage de présentation CSS sans redessiner la marque.
  Ce choix remplace le monogramme provisoire dans les points d’entrée du site.
- Bootstrap staging interactif dans un terminal local, mot de passe masqué et
  confirmé, sans stockage de l’email ni du secret dans la configuration versionnée.

## Icône SVG et bannière — 4 décembre 2026

- Nouvelle instruction explicite : utiliser le SVG comme icône de marque,
  placer le JPEG de bannière aux emplacements adaptés et publier sur staging.
  Elle complète et remplace le choix du JPEG comme petit logo.
- SVG d’origine utilisé sans modification ; favicons ICO/Apple convertis à
  partir du SVG. Conventions de métadonnées de la version Next.js installée.
- Bannière sans recadrage sur accueil et À propos. Partage global avec repli
  pour les contenus sans couverture ; aucune couverture réelle remplacée.
  Pas de nouveau service, module métier, migration ou déploiement VPS.
