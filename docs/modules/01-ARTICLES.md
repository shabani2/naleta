# M1 — Socle, articles et expérience éditoriale initiale

## Objectif et périmètre
Livrer un média utilisable localement, avec un vrai parcours éditorial et un accueil professionnel. Inclut bootstrap Docker, modèle User/Category/Article/MediaAsset/AuditEvent, authentification interne, couverture image, CMS articles, catégorie et pages institutionnelles. M2–M6 exclus sauf contrats communs nécessaires. Aucun placeholder interactif pour fonctionnalités futures.

## Séquence
1. Inspecter dépôt, Docker et ports; initialiser Next.js App Router/TypeScript strict/pnpm si vide. Installer shadcn/ui, tokens, fonts, layouts et outillage. Épingler versions, lockfile, lint (ESLint CLI compatible), typecheck, tests. Mettre .env.example et .gitignore.
2. Docker Compose dev + Dockerfile production standalone + migrations séparées. PostgreSQL dédié, volumes, health, documentation. Vérifier 3001/5433 ou alternatives sans arrêter d'autres projets. Implémenter Prisma et migration M1; bootstrap admin sécurisé, seed catégories de démo et articles fictifs explicitement étiquetés sur environnement de test uniquement.
3. Auth.js Credentials, permissions serveur, contrôle session active/version, limite de tentatives, login et logout. Admin shell responsive, sidebar, menu compte, dashboard simple (compteurs articles réels). Catégories CRUD (désactivation si référencée, pas suppression destructive).
4. Éditeur : title (max 150), slug généré modifiable avant publication (max 160), excerpt (max 300), body TipTap JSON max 200 KiB avec validation serveur, catégorie, couverture, alt/crédit, SEO title/description facultatifs (60/160 indicatifs), featured. Rédacteur crée/modifie DRAFT, soumet IN_REVIEW, admin retourne avec motif ou publie, retire et réouvre; conflit version. Pas de scheduling. Image couverture via upload validé; corps sans image inline jusqu'à M3. Prévisualisation privée. Liste admin filtrée par statut/catégorie, pagination, confirmation d'actions. Retour en brouillon motivé et audit sans PII.
5. Front public : `/`, `/histoires`, `/histoires/[slug]`, `/a-propos`, `/contact`. Accueil avec une principale et histoires secondaires selon données réelles, liste paginée, catégorie, détail avec lecture immersive, partage copie lien, page 404. Contact affichage coordonnées réelles si configurées par env/document validé, sinon état neutre; pas de formulaire factice. Mission et valeurs issues de source. Navigation responsive, SEO/OG/sitemap/robots. Pas de CTA vers modules non livrés.
6. Tests, recette et documentation. Préparer fixtures admin/éditeur sans secrets committés. Mettre à jour état et décisions; attendre validation.

## Routes / UI
| Route | Exigence |
|---|---|
| `/` | Hero éditorial, sélection réelle, grille, mission, footer |
| `/histoires?categorie=slug&page=1` | Liste, filtre, pagination, skeleton/empty/error |
| `/histoires/[slug]` | Titre, auteur, date, chapô, couverture, corps, partage, SEO |
| `/a-propos`, `/contact` | Mission/vision/valeurs, contact réel si fourni |
| `/connexion` | Formulaire accessible, erreur générique, redirection sûre |
| `/admin`, `/admin/articles`, `/admin/articles/nouveau`, `/admin/articles/[id]` | Dashboard, table/cartes, éditeur, preview, workflow |
| `/admin/categories` | Admin uniquement, édition, désactivation |
| `/api/health`, `/api/auth/[...nextauth]`, `/api/media`, `/api/media/[id]` | Contrats communs |

## Critères d'acceptation vérifiables
- Compose démarre, DB saine, HTTP 3001 répond; 3000 autre projet intact; redémarrage conserve données/images; build prod et job migration documentés.
- Anonyme et utilisateur désactivé ne peuvent ni lire brouillon ni appeler actions admin, y compris ID direct et médias privés. Rédacteur ne peut publier ni gérer catégories. Admin bootstrap sans compte public ni mot de passe fixe.
- Rédacteur crée un brouillon, soumet; admin valide, article visible accueil/liste/détail/sitemap; retrait le rend inaccessible et retire couverture publique si aucune autre référence. Test retour en brouillon et conflit version; slug en double rejeté proprement.
- Formulaire refuse corps vide pour publication, URL malveillante, image invalide/trop grande; données et fichiers persistent. Aucun HTML injecté ne s'exécute.
- Navigation clavier, menu mobile, formulaire et éditeur utilisables à 360/768/1440 px; aucune page vide fictive ni bouton sans action; identité Naleta respectée, captures disponibles.
- Lint/typecheck/unit/int/e2e/build et smoke Docker réels; exceptions documentées. DoD commun et état projet mis à jour.
