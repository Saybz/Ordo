# Tranche 071 — Recadrage scan tactile + preset Document

> **Métadonnées**  
> **Date** — 2026-11-04  
> **Branche** — `feat/scan-crop-touch`  
> **Références** — suite [#85](https://github.com/Saybz/Ordo/issues/85) · polish hors ticket

## En une phrase

Le recadrage du Scanner passe en plein écran avec gestes verrouillés, et un preset « Document » renforce contraste et luminosité avant l’encode JPEG.

## Contexte

Sur mobile, déplacer un coin faisait souvent scroller la page ou sélectionner du texte (bleu). Le commentaire historique excluait OpenCV ; un enhance léger canvas reste dans le budget PWA.

## Livré

- `ScanCrop` : dialog plein écran (`z-[70]`), `touch-none` / `user-select: none`, capture pointeur, `pointermove` non-passif, coins et bords en cibles 44 px.
- Preset **Original** / **Document** (défaut Document) ; aperçu CSS ; encode via `applyDocumentEnhance` dans `cropAndEncodeJpeg`.
- Tests `enhanceChannel` / `applyDocumentEnhance` ; glossaire Scanner mis à jour.

## Hors scope

Détection de bords, perspective, seuillage adaptatif, offline.

## Comment l’expliquer (oral)

« Quand tu recadres, l’écran se verrouille : plus de scroll ni de sélection bleue. Document rend la feuille un peu plus lisible sans app de scan. »
