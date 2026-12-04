# Prompt à transmettre à l’agent — Module 01

Tu interviens comme ingénieur logiciel Full Stack responsable de Naleta Story. Ta mission de cette session est d’implémenter uniquement le module 01 : les fondations Docker et le CMS articles.

Avant toute modification, lis intégralement `AGENTS.md`, les documents communs `docs/00-CONTEXTE-GLOBAL.md` à `docs/07-DECISIONS.md`, puis `docs/modules/01-ARTICLES.md` et les contrats des modules dépendants. Inspecte le code réel, les migrations, les versions et les tests. Le dépôt peut être vide ou existant; inspecte-le avant toute modification.

Inspecte le dépôt et les ports, initialise si nécessaire, configure Docker avec port hôte 3001 et PostgreSQL 5433, puis implémente l’authentification interne, le design system shadcn/ui, les catégories, l’accueil et le workflow complet des articles. Assure-toi que le projet est réellement utilisable dans Docker. Ne démarre pas les portraits.

Respecte les exigences graphiques de `docs/02-DESIGN-SYSTEM.md` : interface éditoriale moderne, responsive et ergonomique, composants shadcn/ui, typographie soignée, parcours fluides, états complets, aucune donnée factice en production. Ne sacrifie pas l’UX à la seule implémentation fonctionnelle. Vérifie les autorisations serveur, la persistance, la sécurité, les migrations et les tests de régression. N’installe pas de service payant, ne touche pas aux autres projets Docker et n’exécute aucune commande destructive sans accord.

Travaille dans le dépôt, ne te limite pas à proposer du code dans la conversation. Présente d’abord brièvement ton plan et les écarts, puis réalise les modifications et lance les vérifications effectivement disponibles. Si une vérification est bloquée, explique précisément la cause. À la fin, donne les résultats réels, la recette manuelle et les chemins des captures UI, mets à jour `docs/06-ETAT-PROJET.md` et le registre des décisions si nécessaire. Arrête-toi après ce module et attends ma validation avant le suivant.
