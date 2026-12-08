# Conception éditoriale : À propos, Notre équipe et Contactez-nous

## Références
- [Habari RDC — Qui sommes-nous ?](https://habarirdc.net/qui_sommes-nous/) : relier la mission à la rédaction. [Contactez-nous](https://habarirdc.net/contactez-nous/) : une page identifiable séparément.
- [Mongabay Afrique](https://mongabay.org/fr/nos-programmes/bureaux-editoriaux/bureau-afrique/) : présenter les noms et les fonctions, et expliquer le travail éditorial. [L’équipe](https://mongabay.org/fr/lequipe/) : donner un contexte avant les fiches.
- [Actualite.cd — Contact](https://actualite.cd/node/1173) : distinguer la présentation du média et les points de contact de la rédaction.

Les sites servent de référence de structure, pas de source de texte ou de données sur Naleta.

## Pages
- `/a-propos` : identité et mission, étapes de traitement d’un récit, valeurs et liens vers la lecture, l’équipe et la contribution.
- `/equipe` : fiches éditoriales indépendantes des comptes internes. Ne publier que des noms et fonctions approuvés, avec bio courte et photo facultatives. Sans fiche approuvée, aucun faux profil et pas d’indexation de cette page provisoire.
- `/contact` : contribution (formulaire existant), correction et presse/partenariats (courriel officiel configuré). Aucun numéro, promesse de délai, adresse ou second formulaire inventé. Les liens sociaux proviennent des paramètres publics.

## Informations avant publication des fiches et du contact
Pour chaque membre : nom public, fonction, une ou deux phrases de présentation si souhaité, photo dont la publication est autorisée si disponible. Les profils approuvés sont saisis dans `src/lib/editorial-team.ts` par revue de code ; ce premier lot n’ajoute pas de gestion des fiches dans le back-office. Les images autorisées vont sous `public/equipe/`. Valider séparément l’adresse publique de la rédaction, puis la renseigner dans Paramètres du site. Ne pas confondre adresse d’envoi SMTP et adresse publiée.

## Recette
Contrôler les trois routes, les liens croisés dans la navigation et le pied de page, l’accès clavier, les largeurs mobile/desktop, l’absence de fausses fiches et l’état sans adresse. Tester l’adresse officielle configurée (sujets préremplis, aucun message envoyé par la page). Le formulaire de contribution reste indépendant. Rejouer sur le domaine stable après déploiement.

## Illustrations et aperçu staging

Les bannières illustrent Goma et une réunion éditoriale ; ce ne sont pas des photos documentaires. Les cinq fiches de composition, issues de villes du Nord-Kivu et du Sud-Kivu, ne s’affichent qu’en staging si aucune fiche authentique n’a été approuvée. Un libellé les distingue de l’équipe réelle. L’identité publique met en avant Goma comme point de départ et une vocation congolaise, ouverte à la diaspora et au monde. Aucun profil d’aperçu n’est exposé par le code de production. Les transitions CSS prennent en compte la préférence système de mouvement réduit.
