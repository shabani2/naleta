# Notifications transactionnelles de Naleta Story

La fonctionnalité est désactivée par défaut. Il n'y a ni newsletter, ni envoi aux simples visiteurs, ni envoi rétroactif automatique. L’équipe peut répondre manuellement à une contribution existante depuis son dossier.

| Action | Destinataire |
| --- | --- |
| Dépôt d'une histoire | Contributeur (accusé et référence) et boîte de l'équipe |
| Nouvelle attribution | Rédacteur ou administrateur actif attribué |
| Demande de précisions, acceptation ou refus | Contributeur |
| Note interne, archivage ou conversion en brouillon | Aucun |
| Réponse rédigée et confirmée par l’équipe | Contributeur, via l’adresse privée du dossier |

Les messages ne reprennent automatiquement ni le récit, ni les notes, ni les motifs internes.
Le lien du dossier n'est envoyé qu'à l'équipe et reste derrière la connexion.
L’alerte d’un nouveau dépôt affiche l’adresse déclarée (non vérifiée) uniquement
dans le corps du message à la boîte éditoriale configurée : `MAIL_ADMIN_TO`
en production ou `MAIL_INTERNAL_RECIPIENT_OVERRIDE` sur staging. L’adresse
n’apparaît ni dans l’objet, ni dans un en-tête, ni dans l’alerte redirigée vers
la boîte de secours. Le bouton ouvre le dossier pour une réponse éditoriale.
Les réponses du contributeur vont à la boîte éditoriale. L'accusé est limité à
un par heure et par adresse ; ce plafond ne bloque pas les soumissions.
Un visiteur n'a pas besoin de compte et son adresse n'est pas vérifiée par le
formulaire ; le message de confirmation ne contient donc que des éléments neutres.
La réception du formulaire ou une décision reste validée si SMTP échoue.
Une erreur SMTP est journalisée sans adresse ni contenu. L’état affiché distingue la mise en file, la remise au serveur et l’absence de confirmation ; il ne certifie pas la réception dans la boîte du destinataire. Voir [les réponses éditoriales](15-RETOURS-VISITEURS.md).

## Mise en service

1. Vérifier que `naleta.org` dispose d'un service de messagerie. L'achat du
   domaine ne confirme pas l'existence d'une boîte. Si c'est **Hostinger
   Email**, réserver une boîte d'envoi dédiée, par exemple
   `notifications@naleta.org`, et utiliser une boîte éditoriale surveillée
   pour les réponses et les alertes. Si la messagerie dépend d'un autre
   fournisseur, utiliser ses paramètres plutôt que ceux du registrar.
2. Vérifier dans le tableau de bord du fournisseur les MX si la boîte doit
   recevoir des réponses, l'autorisation d'envoi SPF, la signature DKIM et
   la politique DMARC. Appliquer les valeurs du fournisseur à la zone DNS
   autoritative, sans écraser les enregistrements existants ni publier un
   second SPF. Vérifier la signature et l'alignement à la réception avant une
   politique DMARC plus stricte.
3. En **Vercel Preview, branche staging uniquement**, ajouter les variables
   du modèle `.env.staging.example`. Utiliser une boîte d'envoi de test et
   une adresse de recette contrôlée dans `MAIL_RECIPIENT_OVERRIDE`. Sans
   réglage supplémentaire, les notifications automatiques y sont redirigées.
   Une réponse rédigée et confirmée par la rédaction sur staging part à
   l’adresse enregistrée dans le dossier, sans préfixe ni bandeau de recette.
   L’aperçu admin confirme la destination réelle et la boîte de réponse. Si la préproduction utilise encore
   `MAIL_TEST_RECIPIENT`, le réglage reste accepté : ajouter la même valeur
   sous `MAIL_RECIPIENT_OVERRIDE`, redéployer et vérifier avant de retirer
   l’ancien nom. La nouvelle valeur non vide prévaut. Enregistrer le mot de passe SMTP uniquement
   comme secret. Ne pas partager de mot de passe en chat, ni le committer.
4. Hostinger Email : `MAIL_SMTP_HOST=smtp.hostinger.com`,
   `MAIL_SMTP_PORT=465` (TLS dès la connexion), ou `587` (STARTTLS
   obligatoire) ; `MAIL_SMTP_USER` contient l'adresse complète de la boîte
   d'envoi et `MAIL_SMTP_PASSWORD` son secret. `MAIL_REPLY_TO` reçoit les
   réponses et `MAIL_ADMIN_TO` les alertes du formulaire. Passer
   `MAIL_ENABLED=true` uniquement avec ces valeurs complètes.
5. Redéployer puis tester avec une histoire fictive : vérifier le dépôt,
   l'accusé, l'alerte équipe, l'attribution et une décision dans les boîtes
   de recette configurées. Vérifier aussi l'absence de doublon en cas de réémission.
   Examiner le dossier indésirables et les résultats SPF/DKIM/DMARC dans les
   en-têtes. Ne pas utiliser des adresses de visiteurs pour la recette.
6. Configurer séparément le VPS de production (`APP_ENV=production`,
   `APP_URL=https://naleta.org`), avec son propre secret. Ne pas copier
   la redirection de préproduction ni ses identifiants vers la production. Avec
   `APP_ENV=production`, la redirection et les deux options de staging sont ignorées. Les
   réponses vont à l’adresse de la proposition, et les alertes à `MAIL_ADMIN_TO`.
   Pour désactiver les envois : `MAIL_ENABLED=false`, puis redéployer.

## Tester l’accusé et l’alerte dans des boîtes distinctes sur staging

- `MAIL_CONTRIBUTOR_RECIPIENT_ALLOWLIST` : adresses de recette autorisées, séparées par des virgules (25 au maximum). La comparaison ignore la casse et les espaces aux extrémités, mais exige l’adresse exacte : aucun domaine générique ni alias automatique. L’accusé et les décisions d’un contributeur autorisé vont directement à cette boîte. Les autres vont à la boîte de secours `MAIL_RECIPIENT_OVERRIDE`.
- `MAIL_INTERNAL_RECIPIENT_OVERRIDE` : boîte de l’équipe de recette. Les alertes de dépôt et d’attribution en staging y sont envoyées, y compris quand l’auteur n’est pas autorisé en direct. C’est aussi l’adresse de réponse des messages directs. Sans cette variable, les réponses de la rédaction utilisent `MAIL_REPLY_TO` et les notifications automatiques utilisent la boîte de recette.
- Renseigner seulement des boîtes dont l’équipe a vérifié le contrôle et l’accord pour la recette. Déposer une proposition synthétique depuis une adresse autorisée et vérifier les deux remises, puis vérifier qu’une adresse non autorisée ne reçoit pas de notification automatique directement. Dans l’aperçu d’une réponse, contrôler **Destinataire effectif** et **Répondre à**. L’application refuse une confirmation dont l’aperçu ne correspond plus au routage actuel.

Sources : [paramètres SMTP Hostinger](https://www.hostinger.com/support/1575756-how-to-get-email-account-configuration-details-for-hostinger-email/),
[SMTP sur Vercel](https://vercel.com/kb/guide/serverless-functions-and-smtp).
