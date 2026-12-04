# Module 5 — Recherche et découverte

## Périmètre

La route `/recherche` réunit les histoires, portraits et vidéos effectivement
publiés. Les brouillons, archives, dates futures, contributions, notes internes
et comptes utilisateurs sont exclus. Une recherche ne requiert aucun compte.

Les champs du header et du menu mobile conduisent à cette route. La page propose
une recherche textuelle, des filtres partageables, un tri, une pagination et des
filtres actifs supprimables. Les contrôles mobiles sont regroupés dans un Sheet.

Les trois pages de détail affichent au plus quatre contenus associés. Les liens
éditoriaux explicites passent avant les publications récentes de même rubrique.
Les deux extrémités doivent être publiques. La section disparaît si elle est vide.

## Recherche et URL

Exemple :

```text
/recherche?q=ecoles&type=portrait&categorie=innovations&province=%C3%89quateur
```

- `q` : vide ou 2–100 caractères ; espaces normalisés.
- `type` : `article`, `portrait` ou `video` ; absent pour les trois types.
- `categorie` : slug d’une rubrique active. Une rubrique inconnue ou désactivée
  ne produit aucun résultat filtré et un message permet de choisir une autre rubrique.
  Les publications historiques d’une rubrique désactivée restent visibles dans
  une recherche sans ce filtre, conformément aux lectures publiques existantes.
- `province` : valeur officielle du filtre Portraits. Elle exclut les autres types
  et les portraits non localisés. Combinée à `type=article` ou `type=video`, elle
  produit un résultat vide ; l’effet du filtre est annoncé dans l’interface.
- `tri` : `pertinence` par défaut avec un terme ; `recent` sans terme.
- `page` : entier de 1 à 10 000. La page publique affiche 12 éléments ; le service
  accepte une taille maximale de 50. Une page au-delà de la fin redirige à la dernière.

Les URL sont normalisées par redirection : ordre fixe, valeurs par défaut et
paramètres étrangers supprimés. Les paramètres répétés ou invalides affichent
une erreur contrôlée. Les valeurs externes sont liées comme paramètres SQL.

La page porte `noindex, follow` et un canonical `/recherche`. Les combinaisons
ne sont pas ajoutées au sitemap. Aucun suivi des recherches n’est ajouté.
L’alias `/innovations` redirige vers la rubrique active `innovation` ou
`innovations`, ou vers la recherche générale si aucune rubrique ne correspond.
Il ne crée ni nouvelle entité ni page éditoriale dupliquée.

## PostgreSQL et migrations

- `0005_search` installe l’extension locale gratuite `unaccent`, la configuration
  `public.naleta_french` dérivée du français et une fonction de pondération.
- `0006_search_vectors` ajoute un vecteur `tsvector` à Article, Portrait et Video,
  le remplit pour l’existant et le maintient par triggers avant écriture.
  Trois index GIN portent sur ces vecteurs. Les premiers index d’expression de
  0005 sont remplacés sans supprimer de contenu.
- Le vecteur d’un contenu non publié est vide. Le filtrage public vérifie aussi
  `publishedAt <= CURRENT_TIMESTAMP`, y compris après une modification directe en base.
- Pondération : titre/nom A, chapô/résumé/profession B, corps/transcription C.
  Les requêtes passent par `websearch_to_tsquery` et le score `ts_rank_cd`.
  Les égalités sont départagées par date décroissante, type puis identifiant.
- Les accents et flexions françaises sont normalisés. Les phrases entre guillemets,
  `or` et l’exclusion `-mot` suivent la syntaxe PostgreSQL. Aucune correction
  orthographique, tolérance aux fautes ou autocomplétion n’est promise.
- Aucun cache applicatif ou index externe : publication, modification et retrait
  sont pris en compte transactionnellement. Les pages restent dynamiques.
- Prisma décrit le champ comme `Unsupported("tsvector")` avec défaut et index GIN.
  Les fonctions, dictionnaires et triggers sont gérés par les migrations SQL.
  Ne pas remplacer cette procédure par `db push` ni supprimer ces migrations.
- Changer le dictionnaire ou les poids nécessite une migration avec recalcul des
  vecteurs et vérification des index. Les données privées restent hors de ce calcul.

```powershell
pnpm db:migrate:deploy
pnpm db:generate
pnpm exec prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code
```

Le rôle de migration doit pouvoir installer `unaccent` et créer fonctions,
configuration de recherche, triggers et index. Aucun service externe n’est requis.

## Tests reproductibles

Utiliser l’environnement isolé documenté dans `08-RECETTE-M4.md`, base
`naleta_test_m4` sur 5544 et application de recette sur 3101. Les fixtures M5
refusent toute base dont le nom ne commence pas par `naleta_test`.

```powershell
docker compose --env-file .env.test.local -f compose.test.yaml up -d
node --env-file=.env.test.local node_modules/prisma/build/index.js migrate deploy
node --env-file=.env.test.local --import tsx scripts/test-fixtures.ts
pnpm lint
pnpm typecheck
pnpm test
node --env-file=.env.test.local node_modules/vitest/vitest.mjs run --project integration
pnpm build
```

Après le build, charger `.env.test.local` en variables du processus et démarrer
`pnpm start --port 3101`. Dans un second terminal avec les mêmes variables :

```powershell
$env:PLAYWRIGHT_NO_SERVER='1'
pnpm exec playwright test search --workers=1 --output=test-results/m5
pnpm exec playwright test editorial portraits videos contributions accessibility --workers=1 --output=test-results/m5-regression
```

Edge installé peut être sélectionné avec `PLAYWRIGHT_CHANNEL=msedge`. Les profils
desktop et mobile sont des profils Chromium/Edge ; aucune recette Safari n’est déduite.
Les jeux de données sont nommés « Démo M5 » et nettoyés par identifiants après les tests.
L’image associée aux fixtures est générée localement et supprimée ensuite.

### Parcours manuel

1. Chercher un terme présent dans un titre, puis un corps, une profession et une transcription.
2. Comparer `écoles` et `ecoles`. Essayer une phrase, une requête vide et un terme absent.
3. Combiner type/rubrique/province, retirer une puce, réinitialiser, changer de page.
4. Recharger ou partager l’URL ; vérifier que les mêmes filtres sont conservés.
5. Publier puis retirer un contenu : vérifier recherche, associations, sitemap et médias.
6. Vérifier que contributions, notes et coordonnées privées restent absentes.
7. Tester navigation clavier, menu mobile, Sheet de filtres et focus visible.
8. Sur un détail, vérifier les liens explicites en premier et la limite de quatre.

## Mesure locale

Commande réservée à la base de test :

```powershell
node --env-file=.env.test.local --import tsx scripts/search-benchmark.ts
```

Le script ajoute puis nettoie 5 027 contenus de démonstration : 3 023 articles,
1 002 portraits et 1 002 vidéos, avec des corps et transcriptions longs.
Les données initialement présentes dans la base ne sont pas supprimées. Chaque
requête mesurée est filtrée sur la rubrique de test. Le rapport contient la
configuration du poste, la version PostgreSQL, les plans `EXPLAIN ANALYZE BUFFERS`
et 25 mesures après échauffement par scénario.

Résultats enregistrés le 2 décembre 2026 sur Intel Core i5-10310U, 16 Gio de RAM,
Windows et PostgreSQL 17.7 dans Docker, appel local via Prisma :

| Scénario | p50 | p95 | Plan |
|---|---:|---:|---|
| Terme rare `safranunique` | 30,9 ms | 45,2 ms | GIN utilisés |
| Terme fréquent `écoles` | 143,3 ms | 203,8 ms | GIN utilisés |
| Navigation sans terme | 73,3 ms | 126,7 ms | Index et parcours choisis par PostgreSQL |

Ces valeurs incluent l’appel client local et ne constituent pas un SLA.
Le rapport complet est `verification/m5-search-performance.json`.
La première implémentation recalculait les vecteurs en lecture et a expiré pendant
le benchmark ; les vecteurs persistés de 0006 corrigent ce coût.

## Captures et limites

Captures : `test-results/m5/search-états-vide-erreur-n-01c63-on-et-captures-360-768-1440-chromium/`
et le dossier équivalent `-mobile`, fichiers `recherche-360.png`,
`recherche-768.png`, `recherche-1440.png`. Elles sont ignorées par Git.

L’écran d’erreur des paramètres est testé, ainsi que les états vide et succès.
Les pannes complètes du serveur PostgreSQL ne sont pas injectées par les tests
navigateur standards. La convention Next `error.tsx` fournit le bouton de reprise.
La limite historique des statuts HTTP en streaming est décrite dans la recette M4.
La mise en production, les comptes et l’exploitation finale relèvent de M6.

## Références vérifiées

- [PostgreSQL 17 : contrôle et pondération](https://www.postgresql.org/docs/17/textsearch-controls.html)
- [PostgreSQL 17 : dictionnaire unaccent](https://www.postgresql.org/docs/17/unaccent.html)
- [PostgreSQL 17 : index GIN](https://www.postgresql.org/docs/17/textsearch-indexes.html)
- Guides Next installés : `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md`.
