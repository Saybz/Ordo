# Tranche 105 — Compression PDF via Ghostscript (seam SaaS-ready)

Date : 2026-11-20

## Résumé

Compresser avec Ghostscript derrière `compressPdf`, secours images Node, image Docker mise à jour.

## Contexte

Les niveaux Peu/Moyen/Forte convergeaient avec le seul ré-encodage d’images. Pour un usage perso « pro », GS apporte des DPI/JPEGQ distincts ; le seam reste swappable avant un éventuel SaaS (AGPL).

## Fait

- Adapter `compress-pdf-ghostscript.ts` (`-dSAFER`, DPI 200/144/100, JPEGQ 85/72/58)
- Seam `compressPdf` : GS si dispo, sinon `compressPdfImages`
- `ghostscript` dans `apps/api/Dockerfile` (runner) ; `GHOSTSCRIPT_BIN` / `ORDO_COMPRESS_ENGINE` dans `.env.example`
- ADR 007 révisée ; tests args GS + fallback images

## Reste

- Rebuild image API prod pour embarquer `gs`
- En SaaS : retirer GS ou licence Artifex, brancher un autre adapter
