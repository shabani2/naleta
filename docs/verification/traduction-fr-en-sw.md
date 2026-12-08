# Naleta en trois langues : premier lot

Un article, un portrait ou une vidéo conserve un identifiant, une URL et une seule fiche en base. Le formulaire de création propose la langue source avec la langue de lecture active par défaut. La migration attribue le français aux fiches historiques. Le sélecteur Français / English / Kiswahili conserve la préférence sur cet appareil.

Ce premier lot traduit le contenu principal des fiches publiques (titre/résumé/corps des récits, métier/résumé/bio des portraits, titre/résumé/description/transcription des vidéos) et les principaux liens de navigation. Les noms, les destinations des liens, les médias, les comptes et les coordonnées ne sont pas transmis comme champs de traduction. Les brouillons et contributions privées ne sont pas traduits par ce service. Les segments ressemblant à des coordonnées ou à des liens sont laissés tels quels. Cette protection n’est pas une classification exhaustive de données personnelles présentes dans un récit public.

Le fournisseur retenu pour staging est [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/get-started/rest-api/) avec le modèle M2M100. Utiliser exclusivement un compte **Workers Free** : [le forfait gratuit bloque les requêtes supplémentaires](https://developers.cloudflare.com/workers-ai/platform/pricing/) après 10 000 neurones par jour, partagés avec les autres appels Workers AI du compte. Ne pas activer le forfait Workers Paid pour cette intégration. Le code ne vérifie pas le forfait du compte : le vérifier dans Cloudflare avant l’activation.

Dans Vercel, ajouter à **Preview, branche staging uniquement** : **NALETA_TRANSLATOR_CF_ACCOUNT_ID** (identifiant du compte), **NALETA_TRANSLATOR_CF_API_TOKEN** (variable sensible, jeton Workers AI limité au compte concerné), **NALETA_TRANSLATION_ENABLED=true**. L’intégration exige aussi APP_ENV=staging et refuse le runtime Vercel Production même avec des identifiants. Ne jamais copier le jeton dans Git ou le chat. Les jetons R2 ne sont pas utilisés. Redéployer staging après configuration.

Le premier contrôle réel doit couvrir les six sens FR/EN/SW, notamment un article sur un atelier de couture à Goma (noms et chiffres inchangés), un portrait de maraîchère en kiswahili et une transcription en anglais. Vérifier les paragraphes longs, le filtre hors publication, et le retour au texte original si l’API ne répond pas. Faire relire le kiswahili par une personne qui connaît les usages de Goma ; les tests d’intégration simulés ne garantissent pas la qualité linguistique.

La traduction est calculée à la première consultation dans la langue cible, puis mise en cache côté serveur par empreinte du texte, paire de langues et version d’implémentation (renouvellement à 30 jours). Une correction modifie l’empreinte. En cas d’erreur ou de clé manquante, le texte original reste lisible avec un avertissement. Les liaisons, images et URL restent les mêmes. On peut retrouver le texte original en choisissant sa langue source.

Restent séparés : traduction exhaustive de l’interface publique et du back-office, index de recherche pour les traductions, catégories, pages institutionnelles, textes légaux, commentaires, messages transactionnels, langue des anciennes fiches non françaises et des contributions converties, éventuelles URL indexables par langue. Ne pas traduire les textes légaux sans relecture humaine.

## Complément d’implémentation — 8 décembre 2026

La description structurée des vidéos passe désormais dans le même plan que la transcription. Une liste fermée autorise uniquement title, excerpt, profession, bioExcerpt et transcript ; les autres champs restent inchangés, même si leur valeur égale un texte traduit. Les attributs des liens et images ne sont jamais envoyés.

Les régressions simulées couvrent six sens sur couture à Goma, maraîchage en kiswahili et vidéo en anglais, réutilisation du cache, correction du texte, retour à l’original, quotas HTTP 429, erreurs réseau et exclusion des statuts privés. Elles ne constituent ni un appel réel au modèle ni une validation linguistique. Aucun forfait, secret, déploiement ni contenu publié n’a été modifié.
