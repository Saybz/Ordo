# Tranche 045 — Skeletons listes, chrome stable, polish Demander

> **Métadonnées**  
> **Date** — 2026-10-22  
> **Branche** — `feat/scan-pwa-mobile`  
> **Issues** — polish hors ticket · suite de [043](./043-motion-ui.md) / [044](./044-motion-ui-moyennes.md)  
> **Références** — [`docs/design/components.md`](../design/components.md)

## En une phrase

Les listes et fiches concernées passent par des skeletons beige (reflet gauche → droite) au lieu du logo de charge ; le chrome utile (recherche, Importer) reste monté ; Demander et Décrire portent la marque Ordo.

## Contexte

Après l’entrée de page et le `ContentReveal` (043–044), plusieurs écrans montraient encore le `PageLoader` (marque qui pulse) pendant un fetch de liste : sensation de « redémarrage » alors que le shell était déjà là. Sur un dossier, le skeleton mangeait aussi les boutons Importer / Créer / recherche — chrome utile perdu le temps du chargement. Instant Navigation Next.js exigeait aussi que le shell rende toujours `{children}` (sinon segment non monté).

## Livré

### Skeletons (`ordo-skeleton-bone`)

- Reflet beige L→R en boucle ; `PageLoader` réservé auth / Suspense, pas aux listes.
- Variantes : `DocumentsTableSkeleton`, `FindingListSkeleton`, `SimpleListSkeleton`, `HomeSkeleton`, `DemarchesListSkeleton` (titre réel « En cours »), `DemarcheDetailSkeleton`, `BoiteSkeleton`.
- Accueil, Mes documents, Non lus, Favoris, Récents, À vérifier, Corbeille, Démarches (liste + fiche), Boîte, comparer.

### Chrome dossier

- Sur `/folders/[id]` : fil Documents, Importer, Créer un dossier et recherche restent de vrais contrôles pendant le load ; seuls titre / fil d’Ariane et liste passent en bones.
- `EmptyState` : marque figée (pas de pulse = pas de faux chargeur).

### Shell / Instant Navigation

- `AppShell` affiche toujours les enfants (masqués si auth en cours) pour éviter `instant-unrendered-segment`.
- Layout `(app)` + `template` `PageEnter` conservés.

### Marque et Demander

- Boutons **Décrire** / **Décrire à nouveau** / **Décrire N documents** : `OrdoMark` à la place de Sparkles.
- Bottom nav : bordure complète autour de la bulle Demander (silhouette continue avec l’îlot).

## Décisions

1. **Titres de section connus** (« En cours », « Documents ») restent du vrai texte en skeleton — seuls les contenus variables sont bones.
2. **Pas de skeleton « plein écran »** sur une fiche démarche : silhouette proche du ready (retour, titre, table), pas une liste générique.
3. **Chrome stable** = ce que l’utilisateur peut déjà faire sans attendre la liste (chercher, importer) ; les actions dépendantes des données (Décrire N, Renommer…) apparaissent au ready.

## Suite

- Accueil plus « chez soi » (ligne de situation, hero d’alerte) : conception posée, pas encore codée.
- Captures `screens/` une fois le mouvement et les skeletons figés.
