# Tranche 061 — En bref pendant En analyse

> **Métadonnées**  
> **Date** — 2026-10-28  
> **Branche** — `dev`  
> **Issues** — polish hors ticket  
> **Références** — [`058-en-bref-decrire-prompt.md`](./058-en-bref-decrire-prompt.md) · [`docs/design/components.md`](../design/components.md)

## En une phrase

Sur la fiche Document encore « En analyse », la colonne « En bref » est déjà là : pastille, logo qui lit, texte rassurant — même place que Décrire puis Notice.

## Livré

- `DocumentReadingPrompt` : chrome En bref, pastille En analyse, `OrdoLoader`, « Ordo lit ce document », lecture continue si on quitte.
- Fiche : grille xl aussi en `en_analyse` ; prompt mobile / sticky desktop.
- `components.md` aligné.

## Comment l’expliquer (oral)

« Tu ouvres un PDF encore en lecture : à droite, En bref te dit qu’Ordo lit, sans te demander de Décrire. Quand c’est prêt, Décrire ou la Notice prend la même place. »
