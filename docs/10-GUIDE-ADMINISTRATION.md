# Guide interne — M6

## Rédacteur

1. Ouvrir `/connexion` avec les identifiants transmis par un canal privé.
2. Si le mot de passe est temporaire, le remplacer avant tout accès interne.
   Le nouveau secret contient 14 à 128 caractères. Une phrase unique ou un secret
   de gestionnaire de mots de passe convient. Reconnexion après changement.
3. Créer un article, portrait ou une vidéo. Enregistrer les champs et le corps,
   renseigner les images et leurs textes alternatifs, puis soumettre en relecture.
4. Examiner les contributions, consigner les notes internes et convertir une
   proposition acceptée en brouillon. Vérifier chaque information reprise.
5. L’administrateur décide de la publication, du retrait et de l’archivage.

Les coordonnées des contributions restent privées. Aucun compte public,
envoi automatique d’email ou publication directe de contribution n’est ajouté.

## Administrateur

- **Tableau de bord** : compteurs réels par statut, file de relecture commune,
  propositions à traiter, nombre de médias. Les tendances comptent la première
  publication, y compris les contenus retirés, par semaine UTC sur huit semaines.
  Les semaines sans première publication ne sont pas affichées.
- **Comptes internes** : filtrer par nom/adresse, rôle et activité. Créer un
  compte, saisir son secret temporaire et le transmettre hors de l’application.
  Le secret n’apparaît ni dans les listes ni dans l’audit. Le compte doit le
  remplacer à sa première connexion. Il n’y a pas de suppression d’auteur.
- **Fiche du compte** : modifier nom/rôle/activité. Ces modifications révoquent
  les sessions, même si le nom seul change. Désactiver empêche les connexions.
  Réactiver ne rétablit pas les anciens jetons. Une fiche obsolète doit être rechargée.
- **Révoquer les sessions** : confirmer l’opération, puis l’enregistrer. Le prochain
  accès protégé exige une reconnexion. La révocation de votre propre compte
  vous déconnecte immédiatement après l’action.
- **Réinitialiser le mot de passe** : confirmer puis saisir un nouveau secret
  temporaire à transmettre par un canal privé. Les anciennes sessions expirent.
  Pour votre propre compte, utiliser le menu du compte puis le changement personnel
  avec vérification de l’ancien mot de passe.
- **Dernier administrateur** : sa désactivation ou rétrogradation est refusée,
  même lors de requêtes concurrentes. Activer un autre administrateur avant cette action.
- **Catégories** : l’adresse reste stable. Renommer ou désactiver une catégorie
  conserve les références. Supprimer seulement une catégorie sans article, portrait
  ou vidéo ; une confirmation est demandée.
- **Médias** : filtrer tous/utilisés/inutilisés. Une suppression confirmée reste
  refusée si le média est référencé. Les fichiers retirés du public restent privés.
- **Audit** : journal en lecture seule, filtre exact par action/type, dates UTC
  inclusives, pagination de 20. Les identifiants internes remplacent les noms/emails.
  Les détails excluent contacts, textes, secrets et slugs éditoriaux.
- **Paramètres** : nom, slogan, description, contact public et cinq liens HTTPS
  maximum. Une ligne de lien utilise `Libellé | https://adresse`.
  Les modifications affectent les pages publiques et les métadonnées.
  Les réglages enregistrés en base remplacent les valeurs initiales d’environnement.
  Un email vide retire le contact public ; aucun faux contact n’est ajouté.
- **Textes légaux** : saisir des textes réellement approuvés par le responsable,
  puis cocher leur publication. La présence de cette case ne certifie aucune
  conformité juridique. Sans confirmation, les pages affichent un état d’attente.

## Vérification manuelle avant validation propriétaire

Créer un rédacteur temporaire, vérifier le blocage des pages et médias privés,
changer son secret, rédiger puis soumettre un contenu. Publier avec l’admin,
le retrouver par la recherche, retirer et vérifier sa disparition. Révoquer les
sessions du rédacteur depuis une seconde fenêtre et contrôler le refus immédiat
au prochain accès. Vérifier le dernier administrateur, les filtres et l’audit.

Tester le menu mobile, les formulaires au clavier et les largeurs 360/768/1440 px.
Contrôler la mise à jour de l’identité publique, puis remettre les réglages souhaités.
Les jeux de recette sont nommés « Démo » et réservés aux bases `naleta_test_*`.
