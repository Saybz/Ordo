# Tranche 051 — Aperçu Document côté API

> **Métadonnées**  
> **Date** — 2026-10-24  
> **Branche** — (travail en cours)  
> **Issues** — polish UX grille (suite 050)  
> **Références** — [`docs/design/components.md`](../design/components.md) (Bibliothèque)

## En une phrase

La miniature de la grille est un JPEG produit à la lecture du Document et servi par l’API ; le web n’ouvre plus le PDF dans le navigateur.

## Livré

- Génération à l’ingest (`DocumentReadingService`) : page 1 PDF ou image → JPEG, clé MinIO `storageKey.apercu.jpg`.
- `GET /documents/:id/apercu` (session) : propriétaire vérifié ; rattrapage à la demande si l’objet manque (docs déjà présents).
- Copie / purge Corbeille : l’objet aperçu suit le fichier.
- Grille web : `<img loading="lazy">` via `/ordo-api` ; plus de pdf.js ni `sessionStorage` pour les thumbs.

## Comment l’expliquer (oral)

« À la lecture, Ordo pose aussi une petite image à côté du fichier. La grille demande cette image à l’API, comme le téléchargement — jamais MinIO depuis le navigateur. »

## Suite

- Job optionnel pour pré-générer les aperçus manquants en masse (le GET lazy suffit pour l’instant).
