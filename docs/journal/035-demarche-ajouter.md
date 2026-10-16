# Tranche 035 — Démarche : ajouter des Documents

> **Métadonnées**  
> **Date** — 2026-10-16  
> **Branche** — `feat/demarche`  
> **Issues** — [#68](https://github.com/Saybz/Ordo/issues/68) · carte [#60](https://github.com/Saybz/Ordo/issues/60) · nav [#67](https://github.com/Saybz/Ordo/issues/67)  
> **Références** — [ADR 005](../adr/005-demarche-lie-ne-range-pas.md) · [034-demarche-nav.md](./034-demarche-nav.md)

## En une phrase

L’utilisateur relie lui-même un Document à une Démarche, depuis la fiche ou depuis la page de la Démarche.

## Contexte

La Démarche existait en API et en navigation, sans moyen d’y poser un papier depuis l’UI.

## Livré

- Fiche : **Ajouter à une Démarche…** — Démarches en cours, déjà liées cochées, champ **Nouvelle démarche** (crée et ajoute). Bandeau avec lien vers la Démarche.
- Page Démarche : **Ajouter des documents**, recherche par titre, déjà présents signalés.
- Annuler / × / fond ferme sans rien changer.

## Suite

- Carte #60 complète pour le MVP Démarche. Suggestion depuis la Notice, plus tard si besoin.
