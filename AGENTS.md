# Instructions permanentes — Naleta Story

Ces instructions s'appliquent à tout agent (Codex, Claude Code, Muse Code ou autre) intervenant dans le dépôt. Le propriétaire du projet valide chaque module avant le suivant.

## Lecture obligatoire avant toute intervention
1. Lire ce fichier, `docs/00-CONTEXTE-GLOBAL.md`, `docs/01-ARCHITECTURE.md`, `docs/02-DESIGN-SYSTEM.md`, `docs/03-MODELE-DONNEES.md`, `docs/04-CONTRATS-SECURITE-QUALITE.md`, `docs/05-ROADMAP.md` et `docs/06-ETAT-PROJET.md`.
2. Lire intégralement `docs/modules/NN-*.md` correspondant à la tâche et les contrats des modules dépendants. Lire le code réel, les migrations, le lockfile et les tests existants avant de modifier quoi que ce soit. Les spécifications sont une cible, pas une preuve de l'état du code.
3. Signaler les divergences entre contexte, demande et code. Une nouvelle instruction explicite du propriétaire prime; ne pas modifier silencieusement le périmètre ou les décisions.

## Règles de développement
- Développer uniquement le module explicitement demandé. Pas de fonctionnalités anticipées, de refonte globale, de migration destructive ni d'introduction de services payants sans validation. Prévoir des interfaces d'extension simples.
- Next.js App Router, TypeScript strict, pnpm, Prisma/PostgreSQL, shadcn/ui, Tailwind, Auth.js. Monolithe modulaire. Ports hôte par défaut 3001 et 5433; ne jamais arrêter le projet qui utilise 3000, ni réutiliser ses volumes.
- Vérifier les versions réellement compatibles via documentations officielles; épingler les versions et committer le lockfile. Ne pas mélanger la syntaxe Prisma de versions majeures différentes.
- Préserver les fonctionnalités validées. Aucun secret en clair, aucun identifiant admin par défaut en production, aucune donnée utilisateur réelle en seed. Aucun `any` évitable, aucune désactivation de tests ou de vérifications pour masquer une erreur.
- UI française, moderne, éditoriale, responsive, accessible et fonctionnelle; shadcn/ui obligatoire pour les primitives pertinentes, pas de simple assemblage de classes Tailwind. Ne pas utiliser des données fictives comme fallback en production. Les jeux de démo sont explicitement étiquetés en développement.
- Toute écriture doit être validée côté serveur et autorisée; les lectures publiques excluent les contenus non publiés. Utiliser des migrations versionnées et des tests reproductibles.
- Pas de manipulation destructive de Git, Docker ou PostgreSQL (`git reset --hard`, `docker system prune`, `down -v`, `migrate reset`) sans accord explicite. Ne jamais prétendre avoir exécuté un test qui n'a pas été exécuté.

## Procédure de livraison par module
1. Inspecter le dépôt et résumer les écarts, les dépendances et le plan d'implémentation.
2. Implémenter les parcours de bout en bout : modèle, migration, service, validation, interface publique/admin, tests et documentation selon périmètre.
3. Lancer lint, typecheck, tests, build, migrations et smoke Docker. Tester les états vide/chargement/erreur/succès, les autorisations et le rendu 360/768/1440 px. Documenter les tests non exécutables et leur cause.
4. Mettre à jour `docs/06-ETAT-PROJET.md` et `docs/07-DECISIONS.md` si nécessaire, sans réécrire le contexte historique. Donner commandes, fichiers modifiés, résultats réels, risques, procédure de vérification manuelle et prochain module.
5. S'arrêter après le module demandé. Ne pas déclarer le module validé par le client : cette décision appartient au propriétaire.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
