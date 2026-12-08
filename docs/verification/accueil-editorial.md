# Accueil et pied de page de Naleta

- Les textes d’interface de l’accueil existent en français, anglais et kiswahili. Les titres issus du catalogue demeurent dans la langue de la source dans les cartes ; la page de détail conserve le mécanisme de traduction.
- Les chapitres sont tirés uniquement du catalogue publié : priorité à la une, portrait mis en avant et autre récit publié. Sans contenu publié, l’accueil conserve sa mission et son lien vers le catalogue, sans générer de fiches fictives.
- La bannière `public/accueil/goma.webp` et l’illustration `public/accueil/carnet.webp` sont des illustrations originales générées par IA, pas des photos d’un reportage. Elles sont versionnées et peuvent être remplacées en gardant ces chemins (ou en modifiant `landingImages` dans `src/components/editorial/landing-copy.ts`). Vérifier le cadrage sur mobile après remplacement. Les cartes reprennent les couvertures des contenus ; les portraits d’équipe restent soumis au mécanisme d’approbation existant.
- Le carrousel est manuel et ne défile jamais seul. Les mouvements respectent `prefers-reduced-motion` ; sans prise en charge des animations au défilement, le contenu reste visible.
- Dans Administration → Paramètres → Identité publique, renseigner uniquement les URLs officielles dans « Réseaux sociaux ». Vider le champ désactive le lien sans retirer l’icône. Les liens génériques déjà configurés restent disponibles.

## Contrôles à rejouer sur staging
1. Valider le parcours mission → récits → équipe → contribution sur ordinateur et mobile.
2. Contrôler l’image d’introduction et le carnet ; les chapitres ouvrent une vraie page publiée.
3. Avec des contenus publiés, actionner les flèches et les commandes du carrousel, puis défiler au doigt. Sur appareils à mouvement réduit, aucun fondu défilant ni défilement lissé.
4. Depuis le pied de page, changer de langue sans quitter la page, suivre les liens rédaction et contact.
5. Dans un environnement isolé, ajouter une URL officielle à un réseau puis l’effacer ; vérifier qu’elle devient un lien puis redevient une icône non interactive.
