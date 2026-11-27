# Tranche 067 — Drag-and-drop bibliothèque

> **Métadonnées**  
> **Date** — 2026-11-03  
> **Branche** — travail en cours  
> **Issues** — polish hors ticket (emplacement unique, ADR 004)  
> **Références** — [`004-document-emplacement-unique.md`](../adr/004-document-emplacement-unique.md) · [`011-folders-ui-crud.md`](./011-folders-ui-crud.md) · [`012-document-folder-link.md`](./012-document-folder-link.md)

## En une phrase

On range un Document ou un Folder en le glissant sur un dossier (ou le fil d’Ariane), sans quitter la liste et sans saut de layout.

## Contexte

Déplacer existait déjà via menus et dialogues (`PATCH` `folderId` / `parentId`). Le geste manquait sur Mes documents et la page Folder. HTML5 DnD brut a été écarté : fantôme navigateur, clignotements `dragleave`, touch iOS faible.

## Livré

- Dépendances web : `@dnd-kit/core`, `@dnd-kit/utilities`.
- `LibraryDndProvider` : sensors pointeur (8 px) et tactile (délai ~220 ms), `DragOverlay`, pas d’optimistic layout.
- Liste et grille (`DocumentsTable`) : documents et dossiers draggables ; dossiers = cibles ; highlight anneau marque.
- Page dossier : dépôt sur « Documents » (racine) et ancêtres du fil d’Ariane.
- Validation locale (no-op, cycles) alignée sur l’API ; toast après succès / erreur.
- Menus « Déplacer » conservés.

## Choix techniques

- Une seule dépendance DnD, sans sortable (on range, on ne réordonne pas).
- Source atténuée en place ; le fantôme est l’overlay (anti-glitch).
- `isValidLibraryDrop` vit à côté de `collectDescendantIds` dans `folders-tree`.

## Comment l’expliquer (oral)

« Tu prends un fichier ou un dossier, tu le poses sur un autre dossier — ou sur Documents dans le fil d’Ariane. Ordo appelle le même PATCH que le menu Déplacer ; la ligne ne saute pas pendant le drag. »

## Polish UX (même tranche)

- Fantôme sous le curseur : grosse icône dossier/fichier + nom (centré via `snapCenterToCursor`).
- Pendant le drag : dossiers valides en surbrillance (candidate / hot + pastille « Déposer ») ; non-cibles atténuées ; source en silhouette.
- Annonces `aria-live` / dnd-kit (pas de bandeau en flux — évite le saut de layout) ; collision = pointeur dans la hitbox.
- Fil d’Ariane : hitbox élargie sur les cibles.
- Toast après déplacement : action **Annuler** (remet `folderId` / `parentId` d’origine).
- Mobile : long-press ~550 ms (scroll préservé), haptic au soulever, annonces FR dnd-kit, bandeau qui rappelle **⋯ → Déplacer vers…** (voie WCAG).

## Suite

- Drop sur « Mes documents » dans la nav (hors fil d’Ariane).
- Multi-sélection / copie au modificateur si besoin produit.

## Correctif scroll mobile (2026-11-27)

`PointerSensor` (activation à 8 px) réagissait aussi au tactile : un scroll démarrait un drag. Remplacé par **`MouseSensor` seul** (le doigt scroll / sélectionne ; déplacement tactile via ⋮ ou mode sélection #168).
