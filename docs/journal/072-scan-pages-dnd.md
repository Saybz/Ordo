# Tranche 072 — Réordonner les pages du Scanner sur mobile

> **Métadonnées**  
> **Date** — 2026-11-04  
> **Branche** — `fix/scan-pages-dnd`  
> **Références** — suite Scanner (#85) · polish hors ticket

## En une phrase

La liste des pages avant import utilise dnd-kit (tactile) et des boutons Monter / Descendre : le glisser-déposer HTML5 ne marchait pas au doigt.

## Livré

- `ScanPagesList` : `TouchSensor` / `PointerSensor` sur la poignée, dépôt sur une autre ligne.
- Boutons ↑↓ en secours (accessibilité + fiabilité).
- Pas de nouvelle dépendance : `@dnd-kit/core` déjà présent pour la bibliothèque.

## Comment l’expliquer (oral)

« Sur téléphone, tu maintiens la poignée puis tu glisses la page ; sinon tu tapes monter ou descendre. »
