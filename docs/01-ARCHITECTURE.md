# Architecture technique et infrastructure

## Déploiement retenu — 4 décembre 2026

Staging : monolithe Next.js sur Vercel, PostgreSQL 17 sur Neon et fichiers privés
sur Cloudflare R2. Prisma est la couche d’accès SQL ; Next.js exécute les
Server Components, Server Actions et Route Handlers. Aucun serveur API autonome
n’est nécessaire. Production future sur VPS avec image Docker standalone.
Cette décision propriétaire remplace les hypothèses d’hébergement ci-dessous.
Les noms, secrets, contrôles CI et procédures figurent dans `13-STAGING.md`.
L’adaptateur S3 est désormais implémenté ; le stockage local reste utilisable
pour Docker. Runtime Node.js 24 pour le staging, versions réelles dans le lockfile.

## Décision
Monolithe modulaire Next.js App Router, TypeScript strict, React compatible avec Next, Node.js 22 LTS (au minimum 22.12 si Prisma v7; vérifier avant installation), pnpm, PostgreSQL 17, Prisma ORM v7 avec adaptateur PostgreSQL `@prisma/adapter-pg` et `pg` si requis par la version choisie, Auth.js avec Credentials et session JWT courte, Zod, React Hook Form, TipTap, shadcn/ui + Tailwind + Lucide, Motion pour animations ciblées, Vitest et Playwright. Épingler les versions compatibles, documenter la matrice et toute alternative motivée. Utiliser les commandes de Prisma v7, par exemple `prisma migrate dev`, `prisma migrate deploy`, `prisma generate`, et vérifier la configuration `prisma.config.ts`. Ne pas installer automatiquement un major plus récent.

## Organisation cible (adapter si dépôt existant)
```text
src/
  app/
    (public)/
    (auth)/connexion/
    admin/                 # layout et routes protégés, hors layout public
    api/                   # health, auth, uploads et API nécessaires
  components/
    ui/                    # composants shadcn/ui
    layout/                # header, footer, nav, admin shell
    editorial/             # cards, article prose, media, sections
  features/
    articles/              # schema, service, repository, queries, components
    portraits/
    media/
    contributions/
    search/
    admin/
  lib/                     # db, auth, permissions, storage, env, errors, logging
  styles/
prisma/                    # schema, migrations, seed explicite
public/                    # assets statiques approuvés uniquement
scripts/
tests/{unit,integration,e2e}/
docs/
Dockerfile
compose.yaml
compose.prod.yaml
.env.example
.dockerignore
```

Server Components par défaut. Client Components uniquement si interaction (formulaires, filtres, éditeur, menus). Services métier indépendants de HTTP et de React, repository Prisma par domaine si utile; ne pas sur-abstraire. Actions serveur pour formulaires internes et lectures directes via services côté serveur; Route Handlers pour auth, fichiers, santé et interfaces publiques ciblées. Ne pas appeler sa propre API HTTP depuis un Server Component. Module boundaries : un module ne modifie pas directement les données internes d'un autre en contournant ses règles métier.

## Docker local — contrat à implémenter M1
Projet Compose `naleta-story` (ou `COMPOSE_PROJECT_NAME`), services `app` et `db`; éventuellement job `migrate` explicite en production. Pas de `container_name` global ni réseau partagé avec d'autres projets. `app` écoute `0.0.0.0:3000` dans le conteneur, port hôte `127.0.0.1:${APP_PORT:-3001}:3000`. `db` PostgreSQL 17, port hôte optionnel `127.0.0.1:${DB_PORT:-5433}:5432`. Volumes nommés isolés `pg_data`, `media_data`; cache node_modules et .next si développement avec bind mount (le bind mount ne doit pas masquer les dépendances installées). Healthcheck DB `pg_isready` avec variables appropriées; app `GET /api/health` (200 si processus OK, 503 si readiness DB échoue, sans fuite de détails). `depends_on: condition: service_healthy` pour DB; démarrage migration déterministe. Éviter les permissions root et vérifier écriture des volumes par l'utilisateur runtime. Dev : hot reload, polling si Windows/Docker Desktop l'exige. En cas de conflit, modifier le port Naleta, pas arrêter un autre projet.

### Contrat .env.example (valeurs illustratives)
```dotenv
COMPOSE_PROJECT_NAME=naleta-story
APP_PORT=3001
DB_PORT=5433
POSTGRES_DB=naleta
POSTGRES_USER=naleta
POSTGRES_PASSWORD=CHANGE_ME_LOCAL
# URL du processus dans Docker, mot de passe encodé URI si nécessaire
DATABASE_URL=postgresql://naleta:CHANGE_ME_LOCAL@db:5432/naleta?schema=public
APP_URL=http://localhost:3001
AUTH_URL=http://localhost:3001
AUTH_SECRET=CHANGE_ME_GENERATE_RANDOM
# Trust host en local uniquement; en prod configurer le proxy et l'origine de confiance
AUTH_TRUST_HOST=true
STORAGE_DRIVER=local
MEDIA_ROOT=/app/data/media
MAX_IMAGE_BYTES=5242880
# Bootstrap ponctuel, non obligatoire pour chaque démarrage
BOOTSTRAP_ADMIN_EMAIL=
BOOTSTRAP_ADMIN_PASSWORD=
```
L'agent doit refuser les placeholders dans les environnements réels et documenter la génération du secret, le bootstrap admin et les commandes. Pour une commande Prisma sur l'hôte, utiliser `localhost:5433` et non `db`. Préférer exécuter Prisma dans le conteneur pour éviter la confusion. Si `APP_PORT` change, ajuster également les URL publiques. Ne pas exposer DB en production. Pas d'envoi d'email tiers par défaut; notifications de contribution par back-office, extension ultérieure.

## Commandes et scripts attendus
Documenter précisément et rendre exécutables : `docker compose up -d --build`, `docker compose ps`, `docker compose logs -f app`, `docker compose exec app pnpm db:migrate:dev`, `docker compose exec app pnpm db:seed`, `docker compose exec app pnpm admin:bootstrap`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:integration`, `pnpm test:e2e`, `pnpm build`. `docker compose down` doit préserver les volumes. Seed uniquement volontaire en dev/test; bootstrap admin idempotent et sans écraser le mot de passe existant.

## Production (préparer dès M1, finaliser M6)
Dockerfile multi-stage avec `output: 'standalone'`, inclure `public/`, `.next/static/`, client Prisma généré et dépendances runtime. Image non-root, environnement production. Job de migrations séparé avec accès aux migrations et Prisma CLI, avant démarrage de l'app; pas de `migrate dev` en prod ni de CLI supposé disponible dans l'image standalone. Réseau privé, reverse proxy TLS, accès DB restreint, logs stdout, sauvegarde DB et fichiers cohérentes, restauration testée. Pas de décision d'hébergeur ou de domaine avant validation. Pas de Vercel avec stockage local persistant sans changement d'architecture (stockage objet externe et DB hébergée requis).

## Médias
Interface StorageService (put, read/stream, delete, metadata) avec implémentation locale Docker; clés opaques, chemin canonique sous racine, jamais URL de filesystem exposée. Fichiers privés par défaut; endpoint de lecture contrôle rôle ou visibilité via une publication effectivement publique. M1 : image de couverture; M3 : bibliothèque et vidéos par liens YouTube/Vimeo autorisés, pas de transcodage/hébergement vidéo natif. Image re-encodée, métadonnées EXIF retirées, thumbnails adaptés; gestion des références et nettoyage sûr. Prévoir adaptateur objet S3-compatible futur sans l'implémenter.
