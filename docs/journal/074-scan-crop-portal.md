# Tranche 074 — Recadrage Scanner en portail viewport

> **Métadonnées**  
> **Date** — 2026-11-05  
> **Branche** — `fix/scan-crop-portal`  
> **Références** — suite 071 / 073 · polish hors ticket

## En une phrase

L’écran Recadrer est monté sur `document.body` : il n’est plus piégé par le `transform` de `ordo-page-enter`, qui faisait collapse le `fixed` et affichait « Préparation de l’aperçu… » avec les boutons empilés.

## Cause

`position: fixed` sous un ancêtre animé (`transform`) se calcule dans cette boîte. Le crop, hors flux, vidait la boîte → hauteur ~0.

## Livré

- `createPortal(..., document.body)` + `h-dvh w-screen`.
- Blob URL d’image conservé jusqu’à Valider / Annuler (plus de `revoke` immédiat).
