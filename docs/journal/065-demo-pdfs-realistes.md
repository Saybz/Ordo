# Tranche 065 — PDFs démo réalistes et catalogue élargi

> **Métadonnées**  
> **Date** — 2026-11-03  
> **Branche** — `feat/demo-seed-pdfs`  
> **Issues** — suite de [#101](https://github.com/Saybz/Ordo/issues/101)  
> **Références** — [`064-demo-two-accounts.md`](./064-demo-two-accounts.md) · `apps/api/src/demo/`

## En une phrase

La démo Camille affiche quinze documents administratifs FR avec en-tête, marges A4 et texte qui passe à la ligne ; plus de PDF « une ligne qui déborde ».

## Livré

- `buildDemoPdf` : A4, marges, wrap Helvetica (WinAnsi), multipage, pied de page numéroté.
- Catalogue `demo-docs.ts` (15 docs : bail 2 pages, quittance, état des lieux, mutuelle, CR, ordonnance, impôts, RIB, EDF, eau, assurance, bulletin, CAF, attestation employeur, justificatif domicile).
- Seed + 3 Démarches branchés sur ce catalogue ; texte par page aligné sur le rendu.

## Comment l’expliquer (oral)

« Les PDF de la démo sont générés côté API comme de vrais courriers : en-tête d’émetteur, titres, paragraphes coupés proprement. On en a une quinzaine pour que la bibliothèque ait l’air habitée. »

## Suite

- Merger puis redeploy VPS + `POST /internal/demo/reset` pour voir le nouveau jeu.
