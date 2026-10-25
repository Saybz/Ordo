# Tranche 050 — Vue grille bibliothèque

> **Métadonnées**  
> **Date** — 2026-10-23  
> **Branche** — (travail en cours)  
> **Issues** — polish UX (pas de ticket dédié)  
> **Références** — [`docs/design/components.md`](../design/components.md) (Bibliothèque)

## En une phrase

Sur Mes documents et dans un dossier, on peut basculer Liste / Grille : tuiles Ordo (icône + nom + pastilles), pas un Finder dense.

## Livré

- `DocumentsTable` accepte `layout: 'list' | 'grid'` ; bascule mémorisée (`useLibraryLayout` + `LibraryLayoutToggle`).
- Grille minimaliste (3→9 colonnes) : grosse icône Folder brand ; Document = feuille avec aperçu page 1 (`DocumentGridThumb`, lazy + cache PDF, max 2 lectures concurrentes).
- Toute la tuile ouvre ; **⋮** au survol (toujours visible sans hover / tactile).
- Branché sur `/documents` et `/folders/[id]` (recherche comprise).

## Comment l’expliquer (oral)

« Tu bascules en grille : dossiers en grosse icône, fichiers avec un aperçu de la première page. Au survol, les trois points. La préférence est mémorisée. »

## Suite

- Autres listes (Favoris, Non lus…) restent en liste seule.
