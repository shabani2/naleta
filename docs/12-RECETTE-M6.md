# Recette M6 — 3 et 4 décembre 2026

M6 est implémenté pour vérification du propriétaire. Aucune validation client
ou publication externe n’est déduite des tests techniques.

## Fonctionnalités

Comptes internes avec secrets temporaires, changement personnel, rôle/activité,
révocation et protection transactionnelle du dernier administrateur. Audit admin
filtré, paramètres singleton versionnés, identité publique issue de la DB, textes
légaux soumis à confirmation humaine, dashboard et tendances éditoriales réelles.
Catégories à adresse stable et médias filtrés en DB sans limite de 500 entrées.

Migration additive `0007_administration`. Aucun reset ni suppression de données
utilisateur. Les sources déjà non suivies par Git avant cette intervention sont
conservées ; la mise à jour du lockfile est isolée du reste du dépôt historique.

## Vérifications exécutées

- Lint et TypeScript strict réussis. Périmètre explicite : sources, tests, scripts,
  Prisma et configurations ; caches et artefacts exclus.
- Unitaires : **78 réussis**, 12 fichiers.
- `pnpm test:integration` : **22 réussis** sur la base isolée habituelle,
  puis **8 réussis** sur une nouvelle base éphémère créée par `scripts/test-admin.ts`.
  Cette seconde base est supprimée par son nom généré, jamais la base fournie.
  Aucune désactivation de test pour masquer une erreur : projet Vitest distinct
  `administration`, orchestré par la commande d’intégration.
- Concurrence : deux désactivations simultanées laissent un ADMIN actif.
  Sessions obsolètes, claims falsifiés, éditeur, secret temporaire, quotas,
  reset, changement de rôle, audit privé, singleton et conflits testés.
- Compteurs contrôlés sur fixtures ; filtre médias testé avec **501 assets**.
  Catégorie référencée par un portrait conservée et désactivable.
- Navigateurs : **6 parcours M6 réussis** sur ordinateur/mobile via Edge,
  puis **2 contrôles HTTP 404 réussis** sur l’image standalone reconstruite.
  Les derniers contrôles HTTP ont été relancés après la maintenance de sauvegarde.
- Captures dashboard/comptes/audit/paramètres à **360/768/1440 px**, deux profils,
  dans `test-results/m6-delivery/`. Axe WCAG A/AA sans violation sur ces écrans.
  Contrôle visuel du dashboard desktop effectué.
- Régression M1–M5 : **37/42 au premier passage**. Les scénarios en échec ou
  non exécutés ont été couverts par les relances Articles **6/6** et M4 **2/2**.
  Assertion d’URL adaptée au refus `?erreur=acces`, droits toujours vérifiés.
  Délai du long parcours M4 porté à 180 s ; pas de retrait d’assertion métier.
- Parcours M4 étendu : contribution anonyme → conversion → publication → recherche
  → retrait → disparition de la recherche, réussi sur **mobile et desktop**.
  Reprise du 4 décembre : première tentative desktop bloquée avant le formulaire
  par la base de test arrêtée. Base relancée, santé contrôlée ; mobile réussi,
  puis relance desktop réussie en 44,5 s. Aucun résultat de cette tentative
  défaillante n’est présenté comme un succès.
- Migrations déployées sur développement/test ; diff Prisma sans différence.
- `pnpm install --frozen-lockfile --offline` réussi sur l’hôte.
- Audit production : une vulnérabilité transitive Effect corrigée par override
  **3.22.1** ; audit suivant : **zéro vulnérabilité connue**.
- Build local réussi avec URL PostgreSQL volontairement inaccessible sur le port 1.
  Polices Inter/Manrope locales sous OFL ; aucun téléchargement Google au build.
- Images **standard** `runner` et `migrate` construites depuis `Dockerfile` et
  `compose.prod.yaml`, après alimentation du cache Linux. Les premières tentatives
  avaient échoué sur npm, Docker Hub et Google Fonts ; elles ne sont pas comptées
  comme des builds réussis. L’image alternative de diagnostic n’est pas la preuve finale.

## Preuves d’exploitation sur données synthétiques

Source : projet `naleta-story-m6-smoke`, DB `naleta_test_m6_prod`, port 3102.
Restauration : `naleta-story-restore-m6`, DB `naleta_test_restore_m6`, port 3103.
Volumes distincts du développement et des autres projets.

- Runner UID **1001**, santé DB/app, job migration terminé avec succès.
- Rôle applicatif distinct du propriétaire : lecture et ajout autorisés,
  `UPDATE AuditEvent` refusé par PostgreSQL. Vérifié avant et après restauration.
- Santé, article publié, recherche `ecoles` et image : **HTTP 200**.
  Brouillon réel, portrait absent et vidéo absente : **HTTP 404**.
- La limite 404 historique M4 est corrigée : métadonnées bloquantes avec
  `notFound()` pour les détails. Le skeleton Histoires appartient désormais au
  groupe `(liste)` ; il ne force plus un HTTP 200 sur un détail introuvable.
  L’URL `/histoires` et son état de chargement sont conservés. Compromis : les
  métadonnées sont attendues avant le premier envoi de la page.
- Sauvegarde réelle par le script PowerShell : arrêt applicatif, `pg_dump -Fc`,
  archive des médias, manifeste et SHA-256, redémarrage dans `finally`.
- Restauration réelle sur DB et volume vides ; aucune option `--clean` ou reset.
  Job de migration et rôle applicatif recréés avec les secrets cibles.
- Fichier témoin restauré : **126 octets**, SHA-256 identique
  `54f3438b6995d13c3cf620848672168adc22142d1d20ab171f666ec47fe3f91e`.
- Contenu, vecteur français et image retrouvés après restauration **et après
  redémarrage de PostgreSQL et de l’application**. Recherche publique fonctionnelle.
  Brouillon non exposé dans le HTML public.

Les commandes reproductibles figurent dans `docs/11-EXPLOITATION.md`.
Résultats locaux : `.tools/verification/m6-*`, ignorés par Git. Les dossiers de
sauvegarde contiennent uniquement les fixtures synthétiques de cette recette et
doivent rester privés malgré cela. Aucun secret n’est reproduit dans ce document.

## Limites et décisions humaines

Pas de déploiement chez un hébergeur, de domaine/TLS réel ni de test Safari/iOS
natif. Edge est utilisé avec profils desktop/mobile. Pas de simulation exhaustive
de panne PostgreSQL dans le navigateur. La CSP actuelle ne comporte pas encore
de politique de scripts par nonce. Avertissements non bloquants Prisma/OpenSSL,
Vitest, pg et lancement du script pnpm Windows consignés dans les logs.

Les objectifs RPO/RTO, rétention/chiffrement des sauvegardes, supervision, textes
légaux, consentements, droits du logo et durées de conservation restent à valider.
Le guide propose une procédure et ne certifie aucune conformité juridique.
L’audit applicatif n’est pas inviolable face au propriétaire PostgreSQL.

Guide utilisateur : `docs/10-GUIDE-ADMINISTRATION.md`.
Après M6 : recette propriétaire et décisions d’ouverture publique, sans nouveau module automatique.

Contrôle de reprise : les types de routes Next antérieurs au déplacement du
skeleton ont été archivés sous `.tools/`, puis régénérés avec `next typegen`.
Le typecheck après régénération passe ; aucun fichier source ni test n’a été exclu
pour masquer cette erreur. Commit des versions et du lockfile : `2ded202`.
