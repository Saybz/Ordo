# Tranche 030 — Décrire à nouveau

> **Métadonnées**  
> **Date** — 2026-10-13  
> **Branche** — `feat/document-notice`  
> **Issues** — suite de [#59](https://github.com/Saybz/Ordo/issues/59) · carte [#56](https://github.com/Saybz/Ordo/issues/56)  
> **Références** — [GLOSSARY.md](../../GLOSSARY.md) (Notice) · [029-ignorer-fait.md](./029-ignorer-fait.md)

## En une phrase

Une Notice déjà posée peut être décrite à nouveau, sans relire le fichier ni toucher aux Alertes.

## Contexte

Ignorer un fait est définitif sur la fiche. Un document prêt n'a pas de relecture. Sans un geste explicite, une Notice fausse restait en place.

## Livré

- **Décrire à nouveau**, en bas de la colonne « En bref », seulement si une Notice existe. La phrase « Les faits ignorés peuvent revenir. » est visible avant le clic.
- L'API refuse si le Document n'est pas prêt ou n'a pas de Notice. Le bouton de rattrapage ne refait pas une Notice déjà posée.
- Pendant l'attente, la Notice affichée reste. Elle est remplacée quand la nouvelle arrive. Si le modèle ne répond pas, l'ancienne reste.

## Suite

- Cadrer Démarche (#60) et Comparaison (#61).
