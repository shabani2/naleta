# M2 — Portraits de talents congolais

## Objectif
Valoriser développeurs, entrepreneurs, créateurs et artisans du changement par des pages de portrait distinctes des comptes utilisateurs. M1 doit être validé. Réutiliser layout, workflow, auth, éditeur, stockage, catégories et design system; ne pas réécrire le CMS M1.

## Fonctionnel
- Portrait : nom (max 120), profession (max 120), localisation générale/province facultative, résumé (max 300), récit TipTap, réalisations structurées (0–10 items de 200 caractères), photo verticale avec alt/crédit, catégorie facultative, auteur interne, SEO, featured. Aucun contact privé public; admin vérifie l'autorisation avant publication (case de confirmation et audit, sans prétendre vérifier automatiquement).
- CRUD brouillons, revue, retour motivé, publication/retrait/réouverture, preview et version optimiste selon règles communes. Slug stable, unicité dans le type. Lier/délier articles et portraits avec validation des IDs et unicité; relation publique seulement si les deux sont publiés. Pas de création de compte talent.
- `/portraits` grille 3/2/1 avec photo 4:5, nom, profession, localisation si réelle, catégorie et pagination. `/portraits/[slug]` : hero portrait + métier, récit, réalisations, histoires associées. Filtres simples métier via catégorie et province renseignée; recherche globale reportée M5. Ajouter section Portraits sur accueil, navigation, sitemap et liens réciproques articles. `/admin/portraits`, `/nouveau`, `/[id]` : liste, éditeur et sélection d'articles.

## Données et tests
Migration additive Portrait + ArticlePortrait, index et FK selon modèle commun; tests régression M1. Tests : éditeur crée et admin publie; filtre exact, portrait absent si brouillon, relation non publiée invisible des deux côtés, suppression impossible si référencé sauf règle explicite, retrait actualise accueil/sitemap/relations. Valider photo verticale, état sans réalisation ni localisation, long nom sur mobile, XSS et permission. Captures public/admin à 360/768/1440. Vérifier migrations, tests et build, mettre à jour journal. Aucun module vidéo ou contribution à ce stade.

## Coordonnées publiques facultatives
- Bloc « Coordonnées publiques » sur la fiche : site web, Facebook, LinkedIn, X, Instagram, YouTube, TikTok, WhatsApp, Telegram, GitHub, un lien nommé librement, téléphone, e-mail et adresse professionnelle. Icônes accompagnées de texte, zone absente si vide ou non autorisée.
- Zone d’administration réservée aux admins. L’accord de diffusion des coordonnées est distinct de l’autorisation de publier le portrait ; il est enregistré avec une version et une date. Cocher uniquement pour les canaux volontairement publics. Ne pas utiliser d’adresse de domicile ni importer le contact privé d’une contribution.
- Un changement de valeur demande une nouvelle confirmation dans le formulaire. L’accord peut être retiré immédiatement en enregistrant la section sans la cocher, sans retirer le portrait. Vider tous les champs efface les valeurs. L’audit ne contient que l’état d’autorisation et le nombre de champs, jamais les coordonnées.
- Migration additive `0013_portrait_public_contact` : aucun portrait existant ne reçoit de données ni de coordonnées. Tester un portrait sans canal, puis un lien HTTPS autorisé, un téléphone, l’adresse professionnelle et le retrait de l’accord.

## Aperçu éditorial et compétences
- La carte de l’accueil et celle du catalogue partagent le même aperçu : photo, nom, métier, lieu si renseigné, jusqu’à trois compétences, un paragraphe issu du résumé éditorial, puis « Voir plus ».
- L’éditeur peut renseigner jusqu’à huit compétences en lignes séparées. La fiche complète les affiche toutes. Migration additive `0014_portrait_skills` ; aucun jeu de données injecté.
- Une adresse e-mail ou un lien sur les domaines réservés example.com, example.org et example.net apparaît comme non joignable et n’est pas cliquable. Ne pas mettre de contacts fictifs susceptibles de joindre une personne réelle.
