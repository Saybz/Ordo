# Tranche 044 — Motion UI : priorités moyennes

> **Métadonnées**  
> **Date** — 2026-10-22  
> **Branche** — `feat/scan-pwa-mobile`  
> **Issues** — polish hors ticket · suite de [043](./043-motion-ui.md)  
> **Références** — [`docs/design/components.md`](../design/components.md)

## En une phrase

Menus, modales, pastilles de statut et passage skeleton → contenu partagent la même courbe ; la fiche document entre un peu plus marquée.

## Livré

- **Fiche Document** : `ordo-fiche-enter` via `ContentReveal` quand le détail est prêt (~320 ms).
- **Menus ⋮ / Importer** : `ordo-menu` aligné à 200 ms (JS `MENU_MS` + CSS).
- **Modales** : entrée `ordo-modal` + backdrop (même courbe).
- **Pastilles** : `ordo-badge-swap` + `ReadingStatusLabel` (fondu En analyse → Prêt, pas de bounce).
- **Skeleton → contenu** : `ContentReveal` sur Accueil et À vérifier (et fiche).

## Suite

- Skeletons listes + chrome dossier + polish Demander / Décrire : [045](./045-skeletons-chrome.md).
- Priorités basses volontairement écartées (parallaxe, glow, hover partout).
- Shared-element carte → titre : hors scope (coût / gain).
