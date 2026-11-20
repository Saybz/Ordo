# Tranche 104 — Outils : Signatures, Signer, Compresser

> **Métadonnées**  
> **Date** — 2026-11-13  
> **Références** — [ADR 007](../adr/007-outils-pdf.md) · [103-outils-socle](./103-outils-socle.md)

## En une phrase

Signatures hors biblio, pose sur PDF et compression en trois niveaux — toujours un nouveau Document.

## Livré

- Prisma `Signature` + CRUD `GET/POST/PATCH/DELETE /signatures` (+ download URL signée)
- `POST /outils/signer` (placements normalisés, pdf-lib) et `POST /outils/compresser` (raster JPEG, niveaux peu/moyen/beaucoup)
- UI `/outils/signatures`, `/outils/signer`, `/outils/compresser` ; actions fiche PDF Signer… / Compresser…
- Dépendance API : `pdf-lib` (tampon + assemblage pages compressées)

## Choix

- Pas de Ghostscript : compression = ré-encodage des images XObject (texte vectoriel intact).
- Max 5 Signatures / User ; garde démo sur toutes les écritures.

## Suite

Stabiliser en prod (migrate Signature) ; fusion / split hors périmètre.
