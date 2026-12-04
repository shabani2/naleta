# Design system et expérience utilisateur — contrat obligatoire

## Direction artistique
Naleta Story est un média congolais contemporain, humain, crédible et immersif. Le contenu (photographie, titre, récit) doit dominer, pas les éléments décoratifs. S'inspirer des codes de la presse éditoriale : grille asymétrique maîtrisée, grandes unes, hiérarchie typographique, photographie documentaire, espace négatif et rythme vertical. Ne pas recopier un site existant. Pas de landing SaaS générique, cartes systématiquement arrondies, dégradés partout, emojis décoratifs, chiffres inventés, textes IA creux ou animations gratuites.

Logo source : flèches ascendantes bleues et orange, lettrage blanc, fond dégradé bleu nuit (diapos 1 et 7). Demander le logo vectoriel et les droits d'utilisation avant mise en production. Ne pas inventer une version officielle; un wordmark texte temporaire clairement identifié est acceptable.

## Tokens proposés (non officiels)
| Token | Clair | Sombre (option future, pas obligatoire) |
|---|---|---|
| background | #F6F8FC | #081321 |
| surface/card | #FFFFFF | #101E30 |
| foreground | #101B2D | #F5F7FA |
| muted-foreground | #526174 | #A5B4C7 |
| border | #DCE3EC | #293A50 |
| primary | #0759C7 | #67A8FF |
| primary-foreground | #FFFFFF | #081321 |
| brand-blue | #0874FF | #0874FF |
| accent | #FF9000 | #FF9000 |
| accent-foreground | #101B2D | #101B2D |
| destructive | #B42318 | #FFB4AB |
| success | #18794E | #75D6A1 |

Adapter les variables sémantiques shadcn (`--background`, `--foreground`, `--card`, `--primary`, `--ring`, etc.) et Tailwind via la syntaxe de la version installée. Vérifier le contraste WCAG AA (4.5:1 texte normal, 3:1 grand texte et contrôles), notamment orange sur blanc : utiliser texte sombre sur orange, ne pas employer orange pour texte fin sur blanc. Thème clair éditorial par défaut; hero et footer bleu nuit. Pas de dark mode incomplet. Font proposée : Manrope pour titres/UI, Inter pour corps et lecture; utiliser next/font avec fichiers locaux ou solution reproductible si build hors réseau; fallback système. Titres 36–56 px desktop/28–36 mobile; H2 26–32; H3 20–24; corps 16–18, interligne 1.65; article 18 px desktop et 16–17 mobile, largeur 65–75 caractères. Labels 14–15. Pas de textes essentiels sous 14 px.

Espacements 4/8/12/16/24/32/48/64/96 px. Conteneur 1280 max, marges 16 mobile, 24 tablette, 40 desktop. Grille 12 colonnes desktop, 8 tablette, 4 mobile; breakpoints 640/768/1024/1280. Radius 8–12 contrôles/cartes; images éditoriales 4–8. Ombres discrètes; focus visible 2 px. Contrôles tactiles 44 px min visés. Images 16:9 pour récits, 4:5 ou 3:4 portraits, 16:9 vidéos; éviter de couper les visages (object-position configurable).

## Primitives shadcn/ui à installer selon besoin
Button, Card (utiliser avec parcimonie pour le public), Badge, Avatar, Input, Textarea, Label, Select, DropdownMenu, Sheet, Dialog, AlertDialog, Breadcrumb, Separator, Skeleton, Tabs, Table, Pagination, Tooltip, Alert, Sonner, Form/Field, Checkbox, Switch, Command, Popover, Collapsible et Sidebar pour admin. Utiliser les primitives accessibles du preset choisi, éviter de les reconstruire inutilement. Composants métier dans `components/editorial` et `features/*`; ne pas mêler requêtes et primitives UI. Icons Lucide avec libellé accessible, aucun bouton purement décoratif.

## Site public
- Header : logo à gauche, navigation horizontale (Accueil, Histoires, Portraits, Vidéos, À propos selon modules livrés), recherche à partir de M5, CTA « Apporter mon histoire » à partir de M4. Mobile : logo et menu Sheet, recherche si disponible. Pas de liens morts; ne montrer une rubrique future qu'après implémentation. Footer : mission concise, navigation, coordonnées réelles, mentions/confidentialité à valider; pas de faux liens sociaux.
- Accueil : une éditoriale avec grande photo, titre lisible et catégorie; deux contenus secondaires si disponibles; dernières histoires en grille 3/2/1 colonnes; rubriques Portraits/Vidéos ajoutées à M2/M3; bandeau CTA contribution à M4; bloc mission bref. Si aucun contenu, afficher invitation institutionnelle sans faux articles. Ne pas utiliser carrousel automatique.
- Liste articles : H1, description courte, catégories, cartes éditoriales (image, catégorie, titre 2–3 lignes, résumé, auteur/date), pagination et état vide. Carte accessible via lien unique, pas d'imbrication de boutons/liens.
- Détail article : breadcrumb, catégorie, H1, chapô, auteur/date, photo et crédit, corps typographié, partage copie du lien, contenus connexes quand M5 livré. Colonne de lecture centrée; légendes et alt; table des matières seulement si utile. Métadonnées SEO, image OG. Pas de sidebar public permanente.
- Portrait : photo verticale, nom, métier, localisation générale, récit, réalisations, liens vers histoires réelles. Vidéo : ratio 16:9, bouton lecture explicite, titre/description/transcription si disponible. Pas d'autoplay ni préchargement lourd.
- Contribution : une colonne de formulaire claire; champs regroupés (identité/contact privés, histoire, consentement), indications de limite, erreurs au champ, revue avant envoi si utile, confirmation avec référence sans exposer données. Mobile sans débordement.
- Recherche : champ avec icône, Enter, filtres par type/catégorie/localisation, chips actifs supprimables, tri clair, bouton réinitialiser, total et pagination; URL partageable. Sheet de filtres mobile. Ne pas injecter de recherche non disponible avant M5.

## Back-office
Sidebar réservée à l'admin, collapsible desktop, Sheet mobile; header avec breadcrumb, utilisateur et déconnexion; zones de travail claires, pas de sidebar sur site public. Dashboard : compteurs réels uniquement, liste « à traiter », actions rapides pertinentes. Listes : titre + action principale, recherche, filtres statut, table desktop et cartes/liste mobile; pagination serveur; colonnes essentielles; badges de statut texte + couleur. Éditeur : largeur lecture + panneau paramètres (statut, catégorie, couverture, SEO) sur desktop, panneaux empilés mobile. Toolbar TipTap accessible (titres H2/H3, gras, italique, liste, citation, liens, image contrôlée); pas de HTML brut. Aperçu protégé; confirmation de publication/retrait; signaler modifications non enregistrées. Modal uniquement pour action courte; pages dédiées pour formulaires longs. Modération : file priorisée par date, détail contribution et contact privé, notes internes et actions permises selon rôle. Erreurs utiles, confirmations via Sonner + état durable; ne pas afficher un toast comme unique indication d'erreur.

## Mouvement, performance et accessibilité
Transitions 150–220 ms (opacity/transform), petites animations d'apparition uniquement si pertinentes; respecter `prefers-reduced-motion`. Pas d'animation retardant le premier rendu ni de scroll-jacking. Navigation clavier intégrale, skip link, focus restauré après modal, `aria-live` sur résultats/erreurs, labels persistants et * obligatoire accompagné d'une indication textuelle, hiérarchie H1/H2 correcte, liens descriptifs. Optimiser images (sizes, WebP/AVIF, priorité hero), lazy-load médias hors viewport, placeholders de ratio stable, imports dynamiques pour éditeur et embeds. Viser LCP <= 2,5 s, INP <= 200 ms, CLS <= 0,1 au p75 en production quand mesures disponibles; ne pas prétendre les avoir atteints sans données. Tester 360/390/768/1024/1440 px, clavier et zoom 200 %, capture desktop/mobile et audit axe sur parcours principaux. Pas de débordement horizontal à 360 px. Les états skeleton, vide, erreur, succès, désactivé et loading sont obligatoires.

## Logo fourni — 4 décembre 2026

Le propriétaire a fourni le JPEG `social media naleta.jpg` et demandé son
usage. Il remplace le logo provisoire dans l’en-tête, le pied de page et
l’administration. Le fichier original est conservé dans `public/brand/` ; le
composant `BrandLogo` masque les marges au rendu et conserve le lettrage blanc,
le pictogramme bleu/orange et le fond. Aucun nouveau logo n’a été redessiné.

## Icône et bannière fournies — 4 décembre 2026

Le SVG fourni devient le pictogramme partagé et l’icône du navigateur.
L’ICO et le PNG Apple sont des conversions techniques du même dessin.
Le JPEG de bannière est affiché entier sur les emplacements institutionnels :
accueil et À propos. Il sert aussi aux partages sans couverture éditoriale.
Le précédent JPEG de logo est conservé comme source historique ; il n’est
plus utilisé comme petit logo. Les pictogrammes fonctionnels Lucide restent
liés à leurs actions, pour conserver leur sens et leur accessibilité.
