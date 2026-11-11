# Tranche 094 — Grille : long-press menu, ⋮ sur le média

> **Métadonnées**  
> **Date** — 2026-11-11  
> **Issues** — polish hors ticket  
> **Références** — bibliothèque grille, `RowMenu`, DnD TouchSensor

## En une phrase

En vue grille, les actions ne flottent plus dans le gutter : long-press (ou clic droit) ouvre le menu ; le ⋮ n’apparaît qu’en overlay sur le média au survol / focus.

## Contexte

Sur mobile, une rangée de ⋯ entre les colonnes brouillait la grille (cible petite, asymétrie, confusion avec « ouvrir »).

## Livré

- `LibraryTile` : ⋮ en overlay coin du média ; masqué hors hover / focus / menu ouvert.
- Long-press ~450 ms + `contextmenu` ouvrent le même `RowMenu` (haptic léger).
- TouchSensor DnD passé à 550 ms pour laisser le menu gagner sur un appui immobile.

## Choix

- Pas de mode sélection multi : le menu existant suffit.
- Drag tactile : tenir un peu plus longtemps, ou « Déplacer vers… » dans le menu.

## Comment l’expliquer (oral)

« Tu appuies long sur une tuile pour les actions. Sur ordinateur, le menu apparaît au survol sur la miniature. »
