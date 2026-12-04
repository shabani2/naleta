# Contexte fonctionnel permanent

## Source métier et interprétation
Présentation `Naletastory-presentation.pptx`, 7 diapositives. Slogan : « J'apporte une histoire. Je raconte une histoire. » et « Raconter la RDC telle qu'elle est vraiment » (diapo 1). Le constat (diapo 2) est que le récit de la RDC a été réducteur et souvent raconté par d'autres, tandis que développeurs, entrepreneurs et créateurs émergent. Missions (3) : raconter autrement, donner la parole aux Congolais, changer le regard, valoriser les bâtisseurs, inspirer la jeunesse. Vision (4) : bibliothèque vivante d'histoires, mémoire collective accessible au monde. Valeurs (5) : authenticité, fierté, appartenance, inclusion, impact. Actions et publics (6) : portraits, vidéos/récits d'innovations, contenus numériques, espace où chacun apporte son histoire; Congolais et diaspora, jeunes, médias, partenaires, investisseurs et monde entier. Appel à contribution (7) : « Naleta : apportez votre histoire. »

La présentation exprime une vision, pas des règles métier détaillées. Tout ce qui suit (CMS, rôles, workflow, architecture, routes, design, priorité) est une conception proposée à valider. Le propriétaire a demandé six modules progressifs, Docker/PostgreSQL, un port autre que 3000 et une UI moderne basée sur shadcn/ui.

## Produit
Média numérique éditorial et participatif, pas un réseau social, ni un site vitrine statique. Une bibliothèque de récits vérifiés et d'innovations congolaises : découverte, consultation, partage, proposition d'une histoire, traitement éditorial, diffusion.

## Acteurs
- Visiteur anonyme : consulter les contenus publiés, rechercher, filtrer, partager, proposer une histoire à partir du M4. Aucun compte public dans le MVP proposé.
- Contributeur : visiteur qui transmet son histoire ou propose une autre personne avec son autorisation; contact non public. Ne publie jamais directement.
- Rédacteur (EDITOR) : compte interne, rédige, crée et prépare des contenus; peut examiner et convertir des contributions; soumet ses contenus à la validation d'un administrateur. Ne publie pas ni ne gère les utilisateurs.
- Administrateur (ADMIN) : contrôle éditorial, publication/retrait, catégories, gestion des comptes internes, paramètres, audit. Un administrateur peut également rédiger. Pas de rôle super-admin séparé au MVP.

## Périmètre
M1 : socle technique, authentification interne, accueil, articles et catégories de base, pages institutionnelles À propos et contact simple (coordonnées validées ou état non configuré).
M2 : portraits; M3 : médias; M4 : contributions; M5 : recherche; M6 : administration complète. Voir modules. Innovations : catégorie éditoriale et vue filtrée, pas une entité autonome. Partenaires : affichage seulement si contenu réel validé, pas de logos inventés.

## Règles transversales
- Contenus publics exclusivement PUBLISHED avec date de publication non future. Brouillons, contenus archivés et données privées jamais exposés (API, recherche, sitemap, médias privés).
- Le contributeur donne son consentement au traitement; l'équipe vérifie authenticité, droits, accord des personnes et informations sensibles avant publication. Aucun copier-coller de la contribution brute sur la page publique.
- Le site doit être français, accessible depuis mobile et réseaux faibles, avec partage de liens, pages stables indexables et texte alternatif pour les images. Interface et contenus sont distincts : pas de traduction automatique non relue.
- Aucune publicité, paiement, commentaire, réaction, messagerie publique, newsletter, compte public, IA générative ou traduction multilingue au MVP sans validation. Prévoir évolutivité sans implémenter ces options.
- Le site vise l'authenticité; utiliser des textes concrets, pas de faux témoignages, de chiffres d'impact inventés ou de logos de partenaires fictifs.
