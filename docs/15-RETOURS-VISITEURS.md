# Réponses éditoriales et commentaires des visiteurs

## Répondre à une contribution
Un rédacteur ou administrateur peut préparer un e-mail dans le dossier de contribution et contrôler l’aperçu avant de confirmer. Cette fonction s’applique aussi aux dossiers existants avant archivage. L’adresse reste dans l’espace privé. Le corps du message ne reprend automatiquement ni le récit, ni le titre, ni les notes. Comme l’adresse déclarée par le contributeur n’est pas vérifiée, ne pas inclure de données sensibles dans un message. La configuration SMTP existante est requise. Les environnements hors production utilisent exclusivement la boîte de recette configurée ; aucune adresse de visiteur ne reçoit alors de message. L’effacement du dossier supprime le texte des e-mails privés encore conservé dans Naleta ; il ne rappelle pas un message déjà remis à SMTP.

## Consulter et modérer les commentaires
Les visiteurs utilisent un pseudonyme et écrivent un commentaire en texte simple, sans donner d’adresse e-mail. La rédaction voit les nouveaux messages dans Administration → Commentaires. L’approbation rend le message visible ; le rejet permet aussi de retirer un commentaire déjà approuvé. Un commentaire n’est jamais affiché tant qu’il n’est pas approuvé et que son contenu cible n’est pas public. Les discussions d’une image sont liées à son identifiant : la même image réutilisée peut partager le même fil.

Le quota des commentaires est distinct des contributions. Exécuter `pnpm ops:prune` régulièrement pour purger les traces techniques temporaires ; ne pas activer une confiance implicite dans les en-têtes fournis par un visiteur. Avant mise en production, l’équipe doit décider de la charte de modération et de la durée de conservation des commentaires non publiés.

## Recette sur données de présentation
1. Soumettre une contribution fictive et préparer une réponse. Vérifier l’aperçu, le message lorsque SMTP est désactivé, le routage hors production vers une boîte contrôlée et l’absence du contenu privé dans les journaux. Tester l’envoi réel séparément avec cette boîte et vérifier sa réception avant mise en production.
2. Déposer un commentaire ordinaire sur chaque type de contenu public. Vérifier l’absence publique avant approbation, puis l’affichage après approbation et sa disparition après rejet.
3. Vérifier qu’un brouillon et une image sans usage public n’exposent pas de fil. Vérifier que les comptes non habilités ne peuvent pas modérer.
4. Contrôler les états au clavier et sur mobile ; ne pas utiliser de données personnelles ou contacter de vrais visiteurs pendant la recette.
