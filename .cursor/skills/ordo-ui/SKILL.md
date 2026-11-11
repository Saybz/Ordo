---
name: ordo-ui
description: >-
  Implémente ou compose l’UI Ordo en suivant la DA locale (docs/design)
  avant d’appeler Figma MCP. À utiliser pour écrans web, composants shell,
  tokens, et écrans non maquettés (login, register, upload).
---

# UI Ordo

## Source de vérité (ordre)

1. `docs/design/figma.md` — fileKey, node-ids, screenshots
2. `docs/design/screens/*.png` — référence visuelle
3. `docs/design/components.md` — inventaire composants
4. `docs/design/tokens.md` + `apps/web/app/tokens.css` — variables
5. `GLOSSARY.md` + `.cursor/rules/20-frontend.mdc` — libellés et états
6. Figma MCP — **uniquement** pour resync tokens/écrans ou nouvel écran absent du repo

Ne pas enchaîner des appels MCP « pour vérifier » si le screenshot local suffit.

## Maquette vs MVP produit

La maquette est plus large que le MVP. Ne pas livrer comme features :

- Démarches, Corbeille écran, Outils PDF, « Demander à Ordo », actions assistant IA

Shell MVP : Accueil, Mes documents, Favoris, À vérifier, Importer (upload), Scanner (`/scanner`), user menu.

## Écrans sans frame

Login, register, upload : composer avec tokens + composants DS (bouton, champ). Layout auth centré, **sans** inventer une autre palette. Réutiliser le bouton Importer / patterns listés dans `components.md`.

## Règles d’affichage

- Pastilles : « En analyse », « Illisible » — **pas** de pastille « Prêt »
- Finding / alerte : citer document + page ; pas de jugement juridique
- Chaque écran : loading (skeletons maquette), empty, error, success
- Web → API only (`credentials: 'include'`) ; jamais de clés MinIO

## Responsive

Maquettes = ordinateur seulement. Mobile, tablette et **grands écrans** suivent `docs/design/responsive.md` (seuils `md` / `lg`, `pageMeasure` ultrawide, onglets en bas, tableau en cartes, actions dans ⋮). Un écran n’est terminé que vérifié à 375 / 768 / 1280 px (coup d’œil ≥ 1920 si `pageMeasure`), captures dans la PR.

## Pendant l’implémentation

- Lire le screenshot de l’écran cible avant de coder
- Réutiliser Top Bar / Sidebar / Finding / file-row déjà posés
- Après une grosse resync DA : mettre à jour `docs/design/` (pas seulement le code)
