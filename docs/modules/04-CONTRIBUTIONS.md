# M4 — Apporter mon histoire

## Objectif
Concrétiser la participation : chaque visiteur peut proposer une histoire, l'équipe contrôle et transforme éventuellement la proposition en contenu éditorial. M1–M3 validés. Pas d'inscription ni publication automatique.

## Parcours public
`/apporter-mon-histoire` : explication concise du processus, formulaire avec type (mon histoire/proposer quelqu'un), nom du contributeur 2–120, email valide max 254, nom du sujet requis si OTHER max 120, titre 5–150, récit 100–10000 caractères, profession/localisation facultatives max 120, confirmation droits et consentement explicite non précoché (texte/version à valider client). Aucun fichier ni téléphone requis. Préserver saisie en cas d'erreur, limites et validation accessible. Honeypot, limite taille request, rate-limit DB, validation serveur et protection anti-rejeu appropriée; message neutre pour spam. Confirmation avec référence opaque, pas d'accès public à statut ou contact. Aucun email automatique par défaut. CTA header/accueil/footer uniquement après livraison.

## Parcours éditorial
`/admin/contributions` : file de réception, filtres statut/date/assignation, pagination et compteur à traiter. `/admin/contributions/[id]` : récit en texte échappé, contact privé, consentement, notes, assignation à rédacteur/admin actif. Transition RECEIVED → IN_REVIEW → NEEDS_INFO/ACCEPTED/REJECTED; retour de NEEDS_INFO traité manuellement (contact hors plateforme); motif interne pour rejet et demande d'info. Admin archive. Une fois ACCEPTED, convertir une fois en brouillon Article OU Portrait : formulaire de choix du type, reprendre titre/récit sous forme TipTap sûre pour Article; pour Portrait demander les champs nécessaires; catégorie/auteur déterminés par rédacteur. Ne jamais copier email/notes/identité privée automatiquement dans publication; contrôle explicite du contenu. Conversion transactionnelle, idempotente, référence réciproque interne, CONVERTED. Publication utilise workflow M1/M2. Rédacteur/admin voient contribution; seuls admins purgent/archivent, audit sans texte/contact.

## Données et critères
Migration Contribution, Note, Conversion et contrainte cible exclusive; index statut/date. Tester SELF/OTHER, consentement absent, XSS, spam et rate limit, double soumission réseau (éviter doublon par clé idempotence si possible; ne pas empêcher deux histoires distinctes), double conversion concurrente, invalidation de statut, accès direct anonyme interdit, aucune PII dans logs/sitemap/recherche/HTML public. Soumission puis revue puis conversion → brouillon invisible → admin publie; rejet sans publication. Tester état formulaire, retour d'erreur, confirmation sans fuite, mobile et clavier. Politique conservation/consentement à valider avant prod; documenter suppression contrôlée et rectification. Ne pas implémenter newsletter, compte public, messagerie ou upload contribution.

### Notifications transactionnelles (hors newsletter)

L’option est désactivée par défaut. Une fois activée, le dépôt peut notifier le contributeur et la boîte éditoriale ; l’attribution notifie le membre assigné et les décisions utiles notifient le contributeur. Les motifs internes restent privés. Voir [la configuration](../14-NOTIFICATIONS-EMAIL.md).
