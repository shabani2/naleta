# Recette M6 — Administration Naleta — 8 décembre 2026

Périmètre : staging et exécutions isolées. Aucune publication, modification d’un compte existant, modification des paramètres publics, suppression ou restauration effectuée sur le staging pendant ces contrôles manuels. Les chiffres de catalogue sont ceux observés lors du contrôle ; ils peuvent évoluer.

## Scénarios et résultats

| Domaine | Scénario concret | Observation et preuve |
| --- | --- | --- |
| Tableau de bord | Une responsable ouvre la file des articles en relecture depuis le compteur. | Staging : 1 article annoncé, lien vers `/admin/articles?statut=IN_REVIEW`, 1 ligne de contenu hors en-tête. |
| Tableau de bord | Un rédacteur veut voir les demandes des lecteurs sans exporter leurs contacts. | Staging : liens de statut vers les contributions ; la proposition de Kikwit `NL-9DYPTPHM` apparaît une seule fois dans la liste admin. CI : le tableau de bord n’inclut pas les coordonnées privées. |
| Comptes | Retrouver rapidement les administrateurs disponibles pour une permanence. | Staging : le filtre Administrateur produit `role=ADMIN`. |
| Comptes | Accueillir un rédacteur avec un mot de passe temporaire. | CI isolée : création, secret absent des réponses de service, changement imposé avant l’accès. Aucun compte réel créé ou réinitialisé sur staging. |
| Accès et sauvegarde du rôle admin | Révoquer l’accès d’un collaborateur sortant sans bloquer toute la rédaction. | CI isolée : sessions obsolètes refusées, révocation, désactivation, quota de tentatives de changement du mot de passe ; sous deux désactivations admin concurrentes, une seule passe et le dernier administrateur reste actif. |
| Publication | Une contribution de terrain passe de la réception à la publication, puis est retirée. | CI navigateur isolée : traitement, conversion en brouillon, publication et retrait ; vérification des droits rédacteur/admin et absence de visibilité publique du brouillon. Pas de publication réelle pendant ce contrôle staging. |
| Rubriques | Désactiver une rubrique historique encore utilisée par un portrait. | CI isolée : suppression refusée pour une rubrique référencée ; désactivation réussie avec conservation de la référence. Staging : panneau catégories et commandes visibles, aucune suppression. |
| Médias | Chercher une image disponible pour nettoyer la bibliothèque. | Staging : 36 médias utilisés sur deux pages ; 0 média inutilisé, avec état vide. CI isolée : filtre exact sur 501 médias. |
| Audit | Retrouver l’historique des publications. | Staging : le filtre exact `article.published` produit 20 entrées sur la première page. Le code d’événement est partagé par plusieurs types : le type indiqué à côté du code compte pour l’interprétation. |
| Audit | Isoler les décisions de modération de commentaires. | Staging : l’option « Commentaires » est absente malgré l’enregistrement de ces actions. Correctif dans cette PR : filtre `VisitorComment` accepté côté serveur et ajouté au menu. Tests de validation et de navigation ajoutés. |
| Paramètres | Contrôler la boîte utilisée sans expédier un message. | Staging : diagnostic SMTP réussi, sans envoi. Succès d’authentification ≠ preuve de remise d’un mail. |
| Paramètres | Deux responsables modifient l’identité du site à partir de versions différentes. | CI isolée : version périmée refusée, un seul réglage global, journal sans contact privé. Aucun réglage public changé sur staging ; aucune validation juridique simulée. |
| Exploitation | Vérifier qu’un déploiement est joignable et que le moteur répond. | Workflow staging `47951366887` : santé base et stockage, recherche, 404, accès admin anonyme redirigé et noindex ; rôle Neon applicatif restreint et audit non modifiable par l’application. |
| Restauration | Restaurer sur une base vide avec un volume média déjà occupé. | Défaut confirmé par l’ordre du script : l’import SQL précède le refus du volume. Correctif : contrôles avant import, import SQL en transaction et second contrôle avant extraction. La restauration complète du correctif reste à rejouer sur une cible Docker isolée. |

### Autres limites

- La restauration avec témoin et empreinte SHA-256 est documentée dans la [recette M6 initiale](../12-RECETTE-M6.md) sur Docker du 3–4 décembre. Elle ne constitue pas une restauration Neon/R2 du staging actuel ; aucun service ni donnée active n’a été arrêté ou restauré.
- La précédente [CI de staging](https://github.com/shabani2/naleta/actions/runs/47951366887) est au commit `52d3327`, avant les correctifs proposés ici : 140 tests unitaires, 37 intégrations générales, 8 intégrations admin, 4 tests de stockage, 60 parcours navigateur stockage local et 10 parcours ciblés S3. Ceci ne remplace pas la recette métier ni Safari sur appareil réel.

## Recommandations classées

1. **Avant l’ouverture** : répéter une restauration Neon/R2 sur une branche et un bucket séparés, chronométrer et vérifier une image, un compte et un récit témoin. Fixer la durée de rétention et le délai de reprise acceptable, chiffrer et surveiller les sauvegardes.
2. **Pour la rédaction** : ajouter une file « À traiter aujourd’hui » avec l’âge et le responsable du dossier ; rendre les compteurs cliquables là où ils ne le sont pas.
3. **Pour l’audit** : afficher des libellés métier lisibles (« Publication d’un portrait », « Commentaire modéré ») en conservant le code technique dans les détails et les liens de filtrage.
4. **Pour les accès** : afficher une explication avant de modifier le dernier administrateur et indiquer clairement qu’un changement de rôle ou de mot de passe invalide les sessions.
5. **Pour le mobile** : garder les filtres de listes dans un panneau compact et vérifier l’ordre de navigation au clavier et sur Safari/iOS. Pour les médias, afficher « Utilisé par… » avant de présenter une action de suppression.
