# Tranche 029 — Ignorer un fait

> **Métadonnées**  
> **Date** — 2026-10-13  
> **Branche** — `feat/document-notice`  
> **Issues** — [#59](https://github.com/Saybz/Ordo/issues/59) · carte [#56](https://github.com/Saybz/Ordo/issues/56)  
> **Références** — [GLOSSARY.md](../../GLOSSARY.md) (Notice) · [028-en-bref-ui.md](./028-en-bref-ui.md)

## En une phrase

Un fait faux disparaît de « En bref » ; le type, le résumé et les autres faits restent.

## Contexte

Un montant ou une date faux suffit à ne plus lire la Notice. Corriger la valeur à la main, ou retirer toute la Notice, reste hors de cette tranche.

## Livré

- Chaque fait a **Ignorer**. L'API retire ce fait pour le propriétaire du Document. Un fait d'un autre Document répond 404.
- Le type et le résumé restent, même s'il ne reste plus de fait.
- Une nouvelle lecture remplace la Notice entière : le modèle peut reposer un fait déjà ignoré.

## Suite

- Cadrer Démarche (#60) et Comparaison (#61).
