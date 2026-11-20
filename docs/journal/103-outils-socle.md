# Tranche 103 — Outils PDF : socle (glossaire, ADR, hub)

> **Métadonnées**  
> **Date** — 2026-11-13  
> **Issues** — hors ticket (cadrage produit)  
> **Références** — [ADR 007](../adr/007-outils-pdf.md) · [GLOSSARY.md](../../GLOSSARY.md)

## En une phrase

Poser le vocabulaire et l’entrée de navigation `/outils` avant Signer / Compresser.

## Contexte

Les Outils PDF étaient marqués absents du MVP. La décision figée : résultat = toujours un **nouveau Document** ; Signature = entité hors biblio ; pas de LLM.

## Livré

- Glossaire : **Outil**, **Signature**
- ADR 007 (nouveau Document ; Signature hors biblio ; compression sans Ghostscript)
- Nav **Outils** (sidebar / tiroir) → hub `/outils` (cartes Signer, Compresser, Mes signatures)
- CLAUDE.md et `docs/design/components.md` mis à jour

## Suite

T1 Signatures CRUD → T2 Signer → T3 Compresser.
