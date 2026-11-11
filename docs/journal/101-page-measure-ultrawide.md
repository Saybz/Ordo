# Tranche 101 — Mesure de page pour grands écrans

> **Métadonnées**  
> **Date** — 2026-11-11  
> **Issues** — polish hors ticket  
> **Références** — [`docs/design/responsive.md`](../design/responsive.md)

## En une phrase

Sur ultrawide, le shell reste plein écran ; la **zone utile** est plafonnée (`pageMeasure`) et alignée à gauche pour éviter les lignes trop longues.

## Contexte

Passer Démarches en pleine largeur remplissait le vide à 1280 px mais étirait Nom → Échéance sur 34″. La solution pro est un plafond de mesure, pas le full-bleed.

## Livré

- `apps/web/lib/page-measure.ts` : `list` (6xl), `library` (7xl), `read` (3xl), `narrow` (2xl).
- Appliqué : Démarches (+ fiche), Corbeille, Accueil, Documents / Folders / Favoris / Non lus / Récents / À ranger, À vérifier, Boîte, Demander, fiche Document, Comparer.
- Convention documentée dans `responsive.md` + skill `ordo-ui`.

## Comment l’expliquer (oral)

« Sur un grand écran, on ne tire pas la liste jusqu’au bord. On garde une largeur confortable à gauche ; la marge à droite, c’est normal. »
