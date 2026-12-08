# Recette du module 5 sur staging — 8 décembre 2026

Ces dix contrôles ont été exécutés dans le navigateur sur le staging public, avant le déploiement de la nouvelle loupe. Ils concernent les contenus existants ; aucune donnée n’a été créée, publiée ni modifiée. Les résultats dépendent du catalogue disponible au moment du contrôle.

| Nº | Situation du visiteur | Action | Résultat observé |
| --- | --- | --- | --- |
| 1 | Un riverain veut retrouver le récit sur les pluies de Ngaliema. | Taper `Ngaliema` en haut du site et valider avec Entrée. | 1 résultat : « À Ngaliema, les riverains cartographient l’eau après l’averse ». |
| 2 | Une enseignante cherche une idée pour ombrager une cour sans saisir les accents. | Rechercher `cour ecole`. | 1 résultat : « À Uvira, une cour d’école gagne de l’ombre ». |
| 3 | Un apprenti veut retrouver le portrait du réparateur de vélos présenté à Goma. | Rechercher `Patrick Ilunga`. | 1 portrait : Patrick Ilunga, Nord-Kivu. |
| 4 | Une lectrice compare les articles et portraits autour de la couture. | Rechercher `couture` sans filtre. | 3 résultats : le récit de Boma, Ruth Kiala et Sarah Nzambe. |
| 5 | Un bénévole cherche un récit sur un sujet absent du catalogue. | Rechercher `Observatoire astronomique à Kisantu`. | 0 résultat ; message « Aucun récit trouvé ». |
| 6 | Un visiteur cherche la proposition privée sur le séchage du manioc à Kikwit. | Rechercher `trois methodes de sechage du manioc`. | 0 résultat ; la proposition privée n’apparaît pas. |
| 7 | Une organisatrice veut une couturière du Kongo-Central. | Appliquer `Portraits` et `Kongo-Central` à `couture`. | 1 résultat : Ruth Kiala ; l’article de Boma et le portrait de l’Équateur sont exclus. |
| 8 | La rédactrice rouvre la recherche filtrée puis élargit son choix. | Recharger l’URL filtrée, puis retirer la pastille Kongo-Central. | L’URL restaure Ruth Kiala seule. Le retrait ajoute Sarah Nzambe, sans supprimer le filtre Portraits. |
| 9 | Un nouveau visiteur parcourt la bibliothèque sans mot-clé. | Ouvrir « Rechercher un récit » et passer à la page 2. | 23 résultats, 12 en première page et 11 en seconde, sans lien répété. |
| 10 | Après le récit sur Ngaliema, un lecteur veut découvrir d’autres initiatives environnementales. | Ouvrir le résultat de Ngaliema et lire « Poursuivre la lecture ». | Trois recommandations : Amani Beya, la cour d’école d’Uvira et les jardins de pluie de Ndesha. |

## Nouveau comportement à vérifier sur le candidat

- La loupe est visible au repos ; elle ouvre et focalise le champ. Les onglets de gauche (ou le bouton de menu mobile) laissent la place au champ.
- Entrée lance la requête et rétablit la navigation, sans bouton d’envoi visible. La page de résultats permet aussi de relancer avec Entrée.
- Échap ou la croix annule et replace le focus sur la loupe. Une requête composée seulement d’espaces reste dans le champ et affiche une consigne.
- Pas d’autocomplétion ajoutée. Le bouton « Appliquer les filtres » reste disponible.
- Les régressions navigateur de la PR couvrent ordinateur et profil mobile. Rejouer la recette sur le domaine stable uniquement après déploiement.
