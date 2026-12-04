# M5 — Recherche et découverte éditoriale

## Objectif
Trouver les récits, talents et vidéos publiés dans une bibliothèque unifiée, sans moteur externe. M1–M4 validés. Ne pas indexer contributions ou comptes internes.

## Fonctionnement
`/recherche?q=...&type=article|portrait|video&categorie=slug&province=...&tri=pertinence|recent&page=1`. Filtres combinables, type optionnel, q 2–100 ou vide pour navigation, province uniquement pour portraits avec valeur renseignée (indiquer l'effet et exclure résultats non localisés si filtre actif), catégorie seulement si active ou existante et autorisée selon contrat public. Validation allowlist, query string canonique, pagination serveur 12/max50. Tri pertinence si requête, sinon récent; tie-break stable type/id/date. Recherche title/nom, chapô, corps textuel, profession, transcription si disponible. Accents et variantes françaises : choisir PostgreSQL full-text + normalisation documentée, tester les cas français, ne pas promettre tolérance aux fautes si non implémentée. Préférer `websearch_to_tsquery('french', ...)`, poids title > excerpt > body, requête paramétrée. Index GIN et EXPLAIN sur dataset représentatif; pas de service externe.

## UI
Champ recherche accessible dans header desktop, mobile Sheet, résultats avec H1, total, type badge, image ratio cohérent, extrait texte échappé, date, lien. Filtres/chips supprimables, réinitialiser, états chargement/vide/erreur, pagination et URL partageable, focus correctement conservé. Pas d'autocomplétion obligatoire; si ajoutée, debounce + annulation requêtes et même règles de visibilité. Pages catégorie/innovation : intégrer filtre existant, alias sans duplication SEO. Contenus liés sur articles/portraits/vidéos : liens explicites d'abord puis récents de même catégorie, max 3–4, exclure contenu courant et non publié, fallback section masquée si vide.

## Recette
Rechercher termes connus, accents, pluriels, requête vide, caractères SQL/XSS, type/catégorie/province combinés, pagination stable, filtre invalide sans 500. Publication visible immédiatement (ou invalidation maîtrisée); retrait exclut résultats/associations/sitemap/médias privés. Vérifier brouillons, PII, contributions et utilisateurs absents. Mesurer requêtes sur fixtures (documenter volume et matériel, p95 si mesuré, pas de performance inventée), vérifier EXPLAIN/indices. UI 360/768/1440, clavier, état vide et régression M1–M4. Recherche noindex, pas de tracking utilisateur. Tests et état projet à jour.
