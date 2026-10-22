# Tranche 043 — Motion UI : priorités hautes

> **Métadonnées**  
> **Date** — 2026-10-22  
> **Branche** — `feat/scan-pwa-mobile`  
> **Issues** — polish hors ticket · suite visuelle de [042](./042-shell-mobile-actions.md)  
> **Références** — [`docs/design/components.md`](../design/components.md) · courbe `cubic-bezier(0.32, 0.72, 0, 1)`

## En une phrase

Le contenu principal, les listes, les zones vides, le chargeur de page et les bandeaux entrent et sortent avec la même courbe courte ; `prefers-reduced-motion` coupe le mouvement.

## Livré

- **Page** : shell remonté dans `app/(app)/layout` (persiste) ; `template` + `PageEnter` animent seulement le contenu (~320 ms). Sans shell persistant, l’entrée était invisible (tout le chrome se remontait).
- **Listes** : `ordo-list-stagger` (cascade ~25 ms) sur accueil, À vérifier, Démarches, Corbeille, tableau Documents ; sortie `ordo-list-item-out` sur Ignorer (Finding) et Restaurer (Corbeille).
- **Vide / charge** : `EmptyState` (marque + message) ; `PageLoader` en fade discret.
- **Toast** : entrée depuis le bas, sortie avant disparition (~220 / 180 ms).
- **Docs** : ligne Motion dans `components.md`.

## Décisions

1. **CSS classes partagées**, pas de lib d’animation — mêmes durées que le shell (dock, menus).
2. **Sortie avant API sur Ignorer** — la carte part tout de suite ; si l’API échoue, elle revient (`throw` après alerte).
3. **Pas de transition de layout entre pages** — seule l’entrée du contenu ; la shell (nav, top bar) reste fixe.

## Suite

- Priorités moyennes : voir [044](./044-motion-ui-moyennes.md).
- Captures `screens/` une fois le mouvement figé.
