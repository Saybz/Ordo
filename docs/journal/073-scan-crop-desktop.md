# Tranche 073 — Recadrage Scanner stable sur desktop

> **Métadonnées**  
> **Date** — 2026-11-04  
> **Branche** — `fix/scan-crop-desktop`  
> **Références** — suite 071 · polish hors ticket

## En une phrase

L’écran Recadrer affiche à nouveau l’image sur ordinateur : aperçu JPEG réduit, cadre dimensionné en pixels (plus de collapse flex + aspect-ratio).

## Cause

`toDataURL` sur la photo pleine résolution plantait / vidait l’aperçu ; `aspect-ratio` + `max-h-full` dans un flex faisait disparaître le cadre, ce qui collait les boutons sous le texte d’aide.

## Livré

- `previewDataUrl` / `fitContainSize` dans `lib/scan/image.ts`.
- `ScanCrop` : `ResizeObserver` → taille explicite du cadre.
