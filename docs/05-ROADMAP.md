# Roadmap et dépendances

Ordre strict de livraison : M1 → M2 → M3 → M4 → M5 → M6. Chaque module est une tranche verticale (DB + métier + UI + tests), utilisable sans attendre le suivant. Le socle de sécurité, design, stockage et back-office minimal est livré dès M1. Ajouter les menus et CTA uniquement lorsque la cible existe. Conserver les migrations et tests précédents.

| Module | Dépendances | Démonstration de sortie |
|---|---|---|
| 01 Articles | Aucune; bootstrap | Docker, admin, rédaction → validation → publication → lecture → retrait |
| 02 Portraits | M1 | Portrait publié, relation article/portrait et navigation |
| 03 Multimédia | M1, M2 | Images, vidéo externe, embeds sûrs, bibliothèque et visibilité |
| 04 Contributions | M1–M3 | Formulaire anonyme, traitement interne, conversion en brouillon |
| 05 Recherche | M1–M4 | Recherche et filtres unifiés sur trois types publiés |
| 06 Administration | M1–M5 | Comptes, droits, audit, dashboard, paramètres et recette finale |

## Gate à chaque module
1. Agent présente plan et implémente uniquement périmètre demandé.
2. Vérifier migrations non destructives, persistance Docker, tests lint/typecheck/build/unit/int/e2e, preuves de responsive/accessibilité et cas de sécurité.
3. Démonstration sur localhost:3001 avec données de démo explicitement étiquetées. Documenter scénarios et comptes de test sans secrets publics.
4. Le propriétaire valide ou demande des corrections. Reporter les écarts dans l'état projet. Aucune progression automatique.

## Recette finale
Tester parcours anonyme complet (accueil → histoires → portraits → vidéos → recherche → contribution), rédacteur (connexion → brouillon → revue → contribution → conversion), admin (publication/retrait → catégories → médias → rôles → audit → paramètres). Tester redémarrage, sauvegarde/restauration sur environnement isolé, navigateur mobile, keyboard, visibilité après retrait et révocation session. Vérifier les décisions client et documents légaux avant publication réelle.
