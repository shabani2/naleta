# Staging — Vercel, Neon et Cloudflare R2

Décision propriétaire du 4 décembre 2026 : staging sur Vercel et Neon,
documents sur R2, future production sur un VPS. L’application reste un
monolithe Next.js : Server Components, Server Actions, Route Handlers ciblés
et Prisma. Prisma accède à PostgreSQL ; le serveur Next.js exécute le métier.

**État au 4 décembre 2026 : actif**, sur https://naleta-staging.vercel.app.
La [pipeline complète](https://github.com/shabani2/naleta/actions/runs/47349962714)
est réussie : 82 unitaires, 30 intégration, 3 S3 et 60 scénarios navigateur.
Le domaine stable passe les contrôles SQL/R2 et HTTP. Deployment Protection
est activé ; connectez-vous à Vercel avec le compte autorisé pour accéder au site.

## Ressources isolées

| Composant | Ressource |
|---|---|
| Dépôt et branche de livraison | `shabani2/naleta`, `staging` |
| Projet Vercel | `naleta-staging`, Node.js 24, région `fra1` |
| Domaine prévu | `https://naleta-staging.vercel.app` |
| Projet Neon | `silent-glade-44185185`, `naleta-staging`, Free |
| PostgreSQL | 17, `aws-eu-central-1`, branche `staging`, DB `naleta_staging` |
| SQL applicatif | `naleta_staging`, connexion poolée, droits limités |
| SQL migrations | `naleta_owner`, connexion directe, GitHub seulement |
| Bucket R2 | `naleta-staging`, WEUR, Standard, privé |
| Préfixe objets | `staging/`, quarantaine `staging/quarantine/` |

Ne pas réutiliser ces identifiants, secrets ou données en production.
`infra/staging.json` contient uniquement les noms et identifiants non secrets.
Les ressources existent ; leur existence ne prouve pas un déploiement réussi.

## Secrets et configuration

GitHub Environment **staging**, limité à la branche `staging` :

La variable de dépôt `STAGING_DEPLOY_ENABLED` reste `false` pendant la
configuration initiale. La passer à `true` seulement lorsque tous les secrets
sont installés. Les contrôles qualité fonctionnent même pendant cette préparation.
Elle est actuellement `true` pour ce projet, après configuration et recette.

| Type | Nom | Usage |
|---|---|---|
| Variable | `VERCEL_ORG_ID` | Équipe propriétaire du projet |
| Variable | `VERCEL_PROJECT_ID` | Projet `naleta-staging` |
| Variable | `STAGING_URL` | Domaine stable HTTPS ci-dessus |
| Secret | `STAGING_DATABASE_URL_UNPOOLED` | Connexion propriétaire Neon directe |
| Secret | `VERCEL_TOKEN` | Jeton de déploiement dédié, expiration et portée limitées |
| Secret facultatif | `VERCEL_AUTOMATION_BYPASS_SECRET` | Smoke si Deployment Protection activé |

Créer un jeton Vercel dédié dans les paramètres du compte si la session CLI
OAuth ne permet pas d’en créer. Ne pas copier la session personnelle CLI
dans GitHub. Choisir une expiration et prévoir sa rotation avant échéance.

Vercel : variables **Preview, branche staging exclusivement**, selon
`.env.staging.example`. Aucun `DATABASE_URL_UNPOOLED`, bootstrap admin,
identifiant E2E ou secret de production dans Vercel. `DATABASE_URL` utilise
le rôle applicatif poolé. Les valeurs sensibles sont chiffrées par Vercel.
Les fichiers `.env*.local`, `.vercel/` et `.tools/` restent ignorés par Git.

Pour R2, créer un jeton **Object Read & Write** limité au seul bucket
`naleta-staging`. Placer Access Key ID et Secret Access Key dans les variables
Preview `S3_ACCESS_KEY_ID` et `S3_SECRET_ACCESS_KEY`. La connexion MCP peut
gérer les buckets sans avoir le droit de créer des jetons : dans ce cas,
utiliser le tableau de bord R2 ou reconnecter avec la permission requise.
Ne jamais publier le bucket ni attribuer les droits administrateur R2 à l’app.

Les politiques CORS et lifecycle versionnées dans `infra/r2/` sont appliquées
au bucket. Seule l’origine stable peut envoyer des fichiers. Pour une recette
sur une URL candidate, ajouter temporairement cette origine exacte, puis la
retirer ; ne pas autoriser `*` ou tous les projets `*.vercel.app`.

## Pipeline

`.github/workflows/quality.yml` contrôle les PR et sert de workflow réutilisable.
PostgreSQL et MinIO y sont éphémères, avec données synthétiques exclusivement.
Les secrets de déploiement ne sont pas accessibles au job qualité.
Le serveur MinIO de test est compilé depuis le commit amont figé
`07c3a429bfed433e49018cb0f78a52145d4bedeb` avec Go 1.24.6 ; ses images
historiques ne sont plus téléchargeables publiquement. Il écoute uniquement
sur la boucle locale du runner et ne sert jamais de stockage applicatif distant.

1. Installer le lockfile figé et générer Prisma et les types Next.js.
2. Lancer lint, types, unitaires, intégration et tests S3 réels sur MinIO.
3. Construire l’application et tester les parcours navigateur local et S3.
4. Sur `staging` uniquement, récupérer les variables Preview de cette branche.
5. Refuser toute configuration qui ne cible pas les ressources staging attendues.
6. Vérifier le build source avant de modifier le schéma distant.
7. Appliquer `prisma migrate deploy`, puis les droits du rôle applicatif.
8. Construire le candidat sur Vercel avec ses secrets non exportables, cible Preview explicite.
9. Vérifier santé DB/R2, recherche, 404, protection admin, robots et `noindex`.
10. Basculer l’alias stable seulement après réussite du smoke.

`vercel.json` désactive les déploiements Git automatiques : GitHub Actions
est l’unique circuit de livraison. La concurrence est sérialisée. Un échec
de smoke laisse l’ancien alias en place. Une migration est déjà appliquée
à ce stade : utiliser des migrations compatibles avec la version précédente.
Ne jamais lancer de rollback SQL destructif automatiquement.

Les clés R2 sont des variables Vercel de type Secret (`sensitive`), limitées
à Preview/branche staging. Le runner contrôle leur présence et leur portée
par métadonnées, sans exporter leurs valeurs. Le build local de validation
utilise une configuration factice ; seul le build distant produit le candidat.
La route de santé vérifie également l’accès R2 en lecture seule (`HeadBucket`).

La première initialisation d’un projet Vercel exige un déploiement étiqueté
Production par la plateforme. Pour `naleta-staging`, une page technique statique
sans données ni secrets a été créée une seule fois avec `--prod --skip-domain`.
Elle ne porte aucun alias. Les déploiements applicatifs ciblent explicitement
Preview ; la production métier demeure le futur VPS.

Le script `staging-alias.ts` utilise l’API Vercel avec le jeton CI limité.
Avant la bascule, il vérifie projet, état READY, branche et SHA du candidat,
et refuse un candidat Production. Le domaine stable est ensuite soumis au même
smoke HTTP. La CLI d’alias cherchait un utilisateur hors de la portée du jeton.

## Médias et confidentialité

Le navigateur demande un ticket authentifié, envoie le fichier directement
dans la quarantaine R2, puis demande la finalisation. Le serveur vérifie compte,
origine, propriétaire, version de session, expiration, taille et format réel.
Un ticket ne peut être finalisé qu’une fois ; quota 20 tickets par 15 minutes.
Le traitement existant réencode les images et retire les métadonnées EXIF.

Entrées : JPEG, PNG, WebP, AVIF, GIF, TIFF et BMP Windows non compressé
(24/32 bits), dans la limite de 5 Mio et 24 mégapixels. Les formats animés
ou multipages fournissent une couverture fixe (première image). HEIC, SVG,
RAW et variantes BMP compressées ne sont pas acceptés. Les originaux sont
contrôlés en quarantaine ; les nouvelles couvertures sont normalisées en
WebP, sans métadonnées, et ajustées automatiquement à un maximum de 4 000 000
octets. Les anciens JPEG, PNG et WebP restent lisibles.

Les fichiers finaux restent privés. `/api/media/[id]` vérifie la publication ou
les droits à chaque lecture et répond avec `private, no-store`. Aucun lien R2
de lecture public ou présigné n’est fourni. Un retrait de publication révoque
l’accès public. La quarantaine expire après 24 heures ; aucun lifecycle ne
supprime les fichiers finaux. Les tickets expirés peuvent être purgés après
leur fenêtre de quota ; conserver les tickets récents pour ne pas annuler ce quota.

## Première activation et recette

Vérifier les secrets ci-dessus, pousser les sources versionnées sur `staging`,
puis suivre le workflow **Staging**. Ne pas lancer les fixtures de test ou le
seed de démonstration dans Neon. Créer le premier administrateur par le script
de bootstrap existant, avec un secret temporaire transmis hors du dépôt.
Ce compte n’est pas créé automatiquement par la pipeline.

Le fichier local ignoré `.env.staging.local` contient la connexion SQL dédiée
et permet un bootstrap ponctuel, sans modifier `.env` de développement.
Choisir `BOOTSTRAP_ADMIN_EMAIL` et un mot de passe aléatoire temporaire de
8 caractères minimum dans un environnement local privé, puis exécuter :

```powershell
node --env-file=.env.staging.local node_modules/tsx/dist/cli.mjs scripts/admin-bootstrap.ts
```

Effacer ensuite les variables de bootstrap de la session. Ne pas les enregistrer
dans GitHub ou Vercel pour les déploiements suivants. Un compte existant n’est
jamais écrasé par ce script. Aucun compte interne initial n’a été créé pendant
la mise en place du staging.

Après le premier déploiement : connecter l’admin, remplacer le mot de passe,
téléverser une image, publier puis retirer un contenu et vérifier sa disparition
de la recherche et l’inaccessibilité du média sans session. Tester mobile et
desktop, ainsi qu’un fichier trop lourd et un format refusé.

`noindex` et robots ne sont pas une authentification. Activer Deployment
Protection pour un staging confidentiel et configurer son secret de bypass
pour les contrôles automatisés. Les textes légaux et droits éditoriaux restent
soumis à validation avant une ouverture publique.

Retour à un déploiement précédent : vérifier sa compatibilité avec le schéma
actuel, refaire le smoke, puis réattribuer l’alias avec `vercel alias set`.
Ne pas restaurer une sauvegarde sur la base active sans procédure dédiée.

## Future production VPS

Le même code et l’adaptateur S3 restent utilisables dans l’image Docker
standalone. La production aura ses propres secrets, base et bucket/préfixe,
avec `APP_ENV=production`, migrations séparées, TLS, sauvegardes DB et R2,
surveillance et restauration testée. `compose.prod.yaml` et le guide
`11-EXPLOITATION.md` constituent le point de départ. Aucun VPS ni workflow de
production n’est créé ou activé dans ce chantier.

## Références officielles

- [Vercel et GitHub Actions](https://vercel.com/kb/guide/how-can-i-use-github-actions-with-vercel)
- [Connexions poolées Neon](https://neon.com/docs/connect/connection-pooling)
- [Authentification R2 et portée des jetons](https://developers.cloudflare.com/r2/api/tokens/)
- [CORS R2](https://developers.cloudflare.com/r2/buckets/cors/)
- [Cycle de vie R2](https://developers.cloudflare.com/r2/buckets/object-lifecycles/)

## Bootstrap interactif sous Windows

Depuis le dépôt local : `pnpm admin:bootstrap:staging`.
La fenêtre demande votre adresse email, un mot de passe temporaire de 8 à
128 caractères, puis sa confirmation. Les deux saisies du mot de passe sont
masquées. Le script charge uniquement `.env.staging.local`, refuse une autre
base que Neon `naleta_staging` et nettoie ses variables de session en quittant.
Un compte existant reste inchangé. Après réussite, ouvrez `/connexion` sur le
staging et remplacez le mot de passe temporaire. Aucun secret à envoyer au chat.
