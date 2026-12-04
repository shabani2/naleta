# Recette et exploitation du module 4

Le module reste soumis à la validation du propriétaire. Les textes de consentement,
le responsable du traitement et la durée de conservation doivent être approuvés
avant une ouverture publique. Aucun service d’email n’est activé.

## Environnements

- Développement : `.env`, application 3001, PostgreSQL 5433, projet Compose `naleta-story`.
- Tests : `.env.test.local`, application 3101, PostgreSQL 5544, projet Compose
  `naleta-story-tests`, base `naleta_test_m4`, volume distinct `test_pg_data`.
- Ne jamais utiliser les URL ou les comptes de production pour cette recette.
- `.env.test.local` et les médias de test sont ignorés par Git et Docker.

Créer `.env.test.local` à partir de `.env.test.example`. Remplacer les secrets,
adapter `MEDIA_ROOT` au poste et conserver la même URL dans `DATABASE_URL` et
`TEST_DATABASE_URL`. Les services d’intégration refusent les noms de base qui
ne commencent pas par `naleta_test`.

```powershell
pnpm install --frozen-lockfile
docker compose --env-file .env.test.local -f compose.test.yaml up -d
node --env-file=.env.test.local node_modules/prisma/build/index.js migrate deploy
node --env-file=.env.test.local --import tsx scripts/test-fixtures.ts
pnpm lint
pnpm typecheck
pnpm test
node --env-file=.env.test.local node_modules/vitest/vitest.mjs run --project integration
pnpm build
```

Pour lancer le serveur et Playwright depuis PowerShell, charger les variables sans
les afficher. Éviter `node --env-file ... next dev` : Next répercute certains
arguments Node dans ses processus enfants, qui refusent cet argument dans `NODE_OPTIONS`.

```powershell
Get-Content .env.test.local | ForEach-Object {
  if ($_ -match '^([A-Z_0-9]+)=(.*)$') {
    Set-Item -LiteralPath ('Env:' + $Matches[1]) -Value $Matches[2]
  }
}
# Dans un premier terminal après le build :
pnpm start --port 3101
# Dans un second terminal avec les mêmes variables :
$env:PLAYWRIGHT_NO_SERVER='1'
pnpm exec playwright test contributions
```

Installer Chromium avec `pnpm exec playwright install chromium`, ou sélectionner
Edge installé via `PLAYWRIGHT_CHANNEL=msedge`. Les captures 360/768/1440 et les
traces des échecs se trouvent dans `test-results/e2e/`.

## Parcours de recette

1. Anonyme : ouvrir `/apporter-mon-histoire`, tester les deux types et les limites.
   Envoyer sans les accords, vérifier les erreurs au champ et la saisie conservée.
   Envoyer un récit de démonstration ; conserver la référence sans coordonnées affichées.
2. Rédacteur : ouvrir la file, filtrer par date UTC, statut et assignation.
   Examiner la proposition, ajouter une note, demander des précisions avec motif,
   reprendre l’examen, accepter puis convertir en article ou portrait.
3. Portrait : saisir explicitement le nom destiné au public et la profession.
   Le nom privé du contributeur ne sert jamais de valeur de repli.
4. Vérifier le lien réciproque interne entre dossier et brouillon. Le brouillon
   reste absent des pages publiques et du sitemap. Ajouter la couverture et les
   informations nécessaires au workflow M1/M2, puis faire publier par un admin.
5. Vérifier l’absence de coordonnées et de notes sur la page publique. Retirer
   la publication et vérifier la 404 et la visibilité des médias.
6. Admin : archiver le dossier, rectifier les coordonnées si nécessaire, puis
   tester l’effacement confirmé des données privées sur une proposition de démonstration.
7. Vérifier clavier, mobile, erreurs de connexion et compte désactivé.

## Limitation des soumissions

Le quota est de cinq nouvelles propositions par heure et par origine. Un verrou
transactionnel PostgreSQL sérialise le contrôle et l’écriture. Les réémissions
de la même clé renvoient la référence existante sans consommer de quota supplémentaire.
Une panne de base ne désactive pas le quota ; un message d’envoi indisponible est affiché.
Les tentatives de plus de 24 heures sont nettoyées lors des soumissions.

Par défaut, aucun en-tête IP client n’est accepté : le quota est partagé. Pour
une installation derrière un reverse proxy maîtrisé, activer
`CONTRIBUTION_TRUST_PROXY=true` et configurer le proxy pour **écraser** `X-Real-IP`
avec l’adresse de sa connexion cliente. Interdire l’accès direct à l’application.
`X-Forwarded-For` est ignoré. Ne pas activer ce réglage sur un serveur directement exposé.

La requête Server Action est limitée par Next à 1 Mio. L’action vérifie en plus
64 Kio de champs, puis les limites métier, dont 10 000 caractères de récit.

## Rectification et effacement

Vérifier l’identité du demandeur hors plateforme, puis utiliser le dossier interne.
Seul un administrateur peut rectifier les coordonnées. Le récit reste un matériau
de travail privé : les corrections éditoriales se font dans le brouillon lié.

Pour effacer : terminer le traitement, archiver, puis choisir « Effacer les données
privées » et confirmer. Le récit reçu, le titre, les coordonnées, les notes,
le sujet, la profession, la localisation et la clé de soumission sont effacés.
La référence opaque, les dates de traitement, la version du consentement,
les événements d’audit sans texte privé et le lien vers le contenu éditorial restent
conservés. Les publications et les sauvegardes ne sont pas effacées par cette action.
Traiter séparément les demandes concernant un contenu publié et appliquer la future
politique de rétention des sauvegardes. Aucun nettoyage automatique à 180 jours
n’est activé sans validation du propriétaire.

## Limite HTTP constatée

Avec le streaming App Router, une page retirée peut répondre HTTP 200 tout en
affichant « Page introuvable » et en excluant le récit et ses données privées.
Le scénario navigateur contrôle donc l’écran introuvable, l’absence du titre
éditorial et l’absence de l’URL dans le sitemap. Les tests de service contrôlent
le résultat public `null`. Garantir un statut HTTP 404 avant le démarrage du flux
reste un point de recette SEO du socle ; ce comportement n’est pas présenté comme
une 404 HTTP vérifiée.

## Références techniques consultées

- [Projets Vitest](https://main.vitest.dev/guide/projects) : options de chaque projet sous `test`.
- [Prisma ORM 7](https://www.prisma.io/docs/guides/upgrade-prisma-orm/v7) : adaptateur PostgreSQL et configuration des migrations.
