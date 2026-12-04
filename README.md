# Naleta Story — modules 1 à 6

Média numérique éditorial congolais. Monolithe Next.js (App Router, TypeScript
strict), pnpm, Prisma 7 + PostgreSQL 17, Auth.js (Credentials), shadcn/ui,
Tailwind 4, TipTap. Voir `docs/` pour les spécifications.

Le staging utilise **Vercel + Neon + Cloudflare R2**. La future production
sera hébergée sur un VPS. Configuration et pipeline :
[Guide staging](docs/13-STAGING.md).

## Prérequis

- Node.js ≥ 22.12, Docker Desktop, ports hôtes **3001** (app) et **5433** (DB).
  Le projet qui utilise le port 3000 n'est jamais arrêté ni touché.
- Sur Windows, le démon Docker exige un shell avec privilèges élevés pour
  `docker ps/up/exec` (erreur `must be run with elevated privileges` sinon).
- Première installation : `pnpm install` à la racine (génère `pnpm-lock.yaml`
  et `node_modules`). Si le réseau coupe les connexions vers
  registry.npmjs.org, relancer : pnpm reprend là où il s'est arrêté.

## Démarrage (développement)

```sh
cp .env.example .env
# Renseigner POSTGRES_PASSWORD et AUTH_SECRET (32+ caractères aléatoires).
docker compose up -d --build
docker compose ps
docker compose exec app pnpm db:generate
docker compose exec app pnpm db:migrate:dev   # migration 0001_init déjà versionnée
docker compose exec app pnpm admin:bootstrap   # avec BOOTSTRAP_ADMIN_* renseignés
docker compose exec app pnpm db:seed           # catégories de démo (dev uniquement)
```

- App : http://localhost:3001 — Admin : http://localhost:3001/admin
- Santé : http://localhost:3001/api/health
- Logs : `docker compose logs -f app` — Arrêt : `docker compose down`
  (`down` préserve les volumes `pg_data` et `media_data`).

`SEED_DEMO_ARTICLES=true pnpm db:seed` crée en plus des articles fictifs
explicitement marqués `[DÉMO]` (dev uniquement, jamais en production).

## Commandes

| Commande | Rôle |
|---|---|
| `pnpm dev` | Serveur Next de développement |
| `pnpm lint` / `pnpm typecheck` | ESLint 10 (config plate) / `tsc --noEmit` |
| `pnpm test` | Tests unitaires (Vitest ; `prisma generate` via `pretest`) |
| `pnpm test:integration` | Workflow articles sur PostgreSQL **de test isolé** (`TEST_DATABASE_URL`, jamais la base locale réelle) |
| `pnpm test:e2e` | Playwright (comptes `E2E_ADMIN_*` / `E2E_EDITOR_*` requis) |
| `pnpm build` | `prisma generate` + build Next standalone |
| `pnpm db:generate` | Régénère le client Prisma (requis avant tests/build) |
| `pnpm db:migrate:dev` | Migration de développement |
| `pnpm db:migrate:deploy` | Migration de production (job `migrate`) |
| `pnpm db:seed` | Seed volontaire dev/test |
| `pnpm admin:bootstrap` | Crée l'admin initial (idempotent, n'écrase jamais) |

Ordre de première vérification : `pnpm install` → `pnpm typecheck` →
`pnpm lint` → `pnpm test` → `pnpm build` → Docker + smoke `/api/health`.

## Comptes et rôles

- `ADMIN` : publication, retrait, catégories, suppression de brouillons.
- `EDITOR` : rédaction, soumission en relecture. Ne publie pas.
- Aucune inscription publique ; login en tentatives limitées (10 / 15 min,
  clé = sha256(email normalisé + IP), messages génériques), sessions JWT 8 h
  révoquées par `sessionVersion`.

## Notes techniques

- Couvertures et images inline contrôlées, bibliothèque et vidéos externes ;
  slug figé après première publication. Un article exige titre, chapô, corps, rubrique active,
  couverture avec texte alternatif.
- Mots de passe : scrypt natif Node (N=16384, r=8, p=1) ; jamais en clair.
- Médias privés par défaut, servis via `/api/media/[id]` après contrôle.
- Versions épinglées en exact dans `package.json` et `pnpm-lock.yaml` présent.


## Module 4 — Contributions

Formulaire `/apporter-mon-histoire`, file `/admin/contributions`, examen,
assignation, notes, conversion unique en brouillon d’article ou de portrait.
Les coordonnées restent privées. Les administrateurs peuvent rectifier les
coordonnées et effacer un dossier privé archivé après confirmation.

La [recette M4](docs/08-RECETTE-M4.md) décrit les tests isolés, les captures,
le quota, le proxy de confiance et la procédure de confidentialité.
Le journal actuel est [docs/06-ETAT-PROJET.md](docs/06-ETAT-PROJET.md).
La validation des textes de consentement et de conservation reste nécessaire
avant une ouverture publique.

## Module 5 — Recherche et découverte

`/recherche` réunit les histoires, portraits et vidéos publiés. Recherche
française sans accents, filtres par type/rubrique/province, tri, pagination et
URL partageable. Les pages de détail proposent quatre contenus associés au maximum.

Les migrations `0005_search` et `0006_search_vectors` ajoutent le dictionnaire,
les vecteurs transactionnels et les index GIN. Appliquer les migrations puis
générer Prisma ; aucune infrastructure de recherche externe n’est requise.

La [recette M5](docs/09-RECETTE-M5.md) décrit la recherche, les migrations, les
tests et les mesures locales. M5 reste soumis à validation propriétaire.
M6 est implémenté et reste soumis à validation propriétaire.


## Module 6 — administration et exploitation

Comptes internes, mots de passe temporaires et personnels, désactivation,
révocation, protection transactionnelle du dernier administrateur, audit filtré,
paramètres publics et dashboard unifié. Polices locales et rôle DB de production
  restreint ; exploitation décrite dans les guides ci-dessous.

- Guide interne : [Administration](docs/10-GUIDE-ADMINISTRATION.md).
- Production, sauvegarde et restauration : [Exploitation](docs/11-EXPLOITATION.md).
- Environnement distinct : `.env.production.example` vers `.env.production.local`.
- Avec `TEST_DATABASE_URL` sur une base `naleta_test_*` : `pnpm test:integration`
  exécute la régression puis crée une base éphémère pour les tests du dernier admin.
  Le lanceur supprime uniquement cette base nouvellement créée après les tests.
  `pnpm test:admin` lance ce second volet seul ; le compte PostgreSQL de test
  doit pouvoir créer une base. Aucune base de développement n’est purgée.
- Navigateurs M6 : `pnpm exec playwright test admin --workers=1` avec les variables
  E2E et le serveur isolé décrits dans la recette M4. Les comptes sont synthétiques.
- La validation propriétaire et les décisions juridiques/exploitation restent requises.
