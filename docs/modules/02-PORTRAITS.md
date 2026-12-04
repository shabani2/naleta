# M2 — Portraits de talents congolais

## Objectif
Valoriser développeurs, entrepreneurs, créateurs et artisans du changement par des pages de portrait distinctes des comptes utilisateurs. M1 doit être validé. Réutiliser layout, workflow, auth, éditeur, stockage, catégories et design system; ne pas réécrire le CMS M1.

## Fonctionnel
- Portrait : nom (max 120), profession (max 120), localisation générale/province facultative, résumé (max 300), récit TipTap, réalisations structurées (0–10 items de 200 caractères), photo verticale avec alt/crédit, catégorie facultative, auteur interne, SEO, featured. Aucun contact privé public; admin vérifie l'autorisation avant publication (case de confirmation et audit, sans prétendre vérifier automatiquement).
- CRUD brouillons, revue, retour motivé, publication/retrait/réouverture, preview et version optimiste selon règles communes. Slug stable, unicité dans le type. Lier/délier articles et portraits avec validation des IDs et unicité; relation publique seulement si les deux sont publiés. Pas de création de compte talent.
- `/portraits` grille 3/2/1 avec photo 4:5, nom, profession, localisation si réelle, catégorie et pagination. `/portraits/[slug]` : hero portrait + métier, récit, réalisations, histoires associées. Filtres simples métier via catégorie et province renseignée; recherche globale reportée M5. Ajouter section Portraits sur accueil, navigation, sitemap et liens réciproques articles. `/admin/portraits`, `/nouveau`, `/[id]` : liste, éditeur et sélection d'articles.

## Données et tests
Migration additive Portrait + ArticlePortrait, index et FK selon modèle commun; tests régression M1. Tests : éditeur crée et admin publie; filtre exact, portrait absent si brouillon, relation non publiée invisible des deux côtés, suppression impossible si référencé sauf règle explicite, retrait actualise accueil/sitemap/relations. Valider photo verticale, état sans réalisation ni localisation, long nom sur mobile, XSS et permission. Captures public/admin à 360/768/1440. Vérifier migrations, tests et build, mettre à jour journal. Aucun module vidéo ou contribution à ce stade.
