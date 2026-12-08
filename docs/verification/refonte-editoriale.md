# Refonte éditoriale de Naleta

Cette refonte part de l’accueil et du pied de page approuvés, sans les remplacer. La palette bleu nuit, ambre et ivoire et la typographie éditoriale servent de repères. Aucune migration ni modification des droits n’est nécessaire.

| Parcours | Écrans | Résultat attendu |
| --- | --- | --- |
| Découvrir | Histoires, Portraits, Vidéos, Recherche | Titres et introduction lisibles, filtres et pagination conservés, états vides utiles. La recherche au clavier se lance avec Entrée ; aucune modification de la loupe du menu. |
| Lire | Histoire, portrait, vidéo, photo | Donner la priorité au récit, à la personne ou au média. Ne pas inventer de coordonnées publiques. Lecteur et transcription, commentaires et modération, publication et données privées inchangés. |
| Participer | À propos, Notre équipe, Contact, Apporter mon histoire | Origine à Goma, méthode, rôles et moyens d’échange clairement séparés. Les ancres du pied de page, les consentements et le fonctionnement de la proposition sont conservés. |
| Confiance et accès | Connexion, changement de mot de passe, mentions légales, confidentialité, 404 | Formulaires et navigation simples. Les documents continuent d’être affichés seulement après validation. La 404 renvoie vers l’accueil ou le catalogue. |
| Rédaction | Tableau de bord, listes, création et édition d’articles, portraits et vidéos | Actions et états plus lisibles ; routes, validations, états et permissions existants conservés. |
| Opérations | Contributions, commentaires, médias, catégories, comptes, audit, paramètres | Lisibilité des listes et des décisions. Les réponses e-mail, adresses sociales et droits ne sont pas modifiés par la refonte. |

## Vérification staging
- Ordinateur et mobile : vérifier Navigation → Catalogue → Détail, affichage et déplacement des filtres, boutons et focus clavier, retour vers la liste et liens du footer.
- Contenus : ouvrir un récit et un portrait publiés, vérifier illustration et texte, ouvrir une photo et sa section de commentaires. Si la vidéothèque est vide, contrôler l’état vide en ligne et vérifier le lecteur dans la CI isolée.
- Public : vérifier l’accès depuis le pied de page aux quatre ancres de Contact ; vérifier la présence des consentements et l’état de confirmation avec des données de recette isolées.
- Rédaction : lire le statut d’un article, ouvrir le formulaire de création, vérifier le circuit de relecture dans les tests isolés.
- Administration : filtrer les files, vérifier l’audit et les réglages, sans envoyer d’e-mail ni modifier les comptes ou les réglages sur staging.
- Aucun partage, changement de branche de production ni déploiement de production dans ce lot.
