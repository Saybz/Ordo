# Tranche 077 — Bilan après « Proposer un dossier »

> **Métadonnées**  
> **Date** — 2026-11-05  
> **Branche** — (locale, hors ticket)  
> **Références** — suite [#75](https://github.com/Saybz/Ordo/issues/75) · [038-rangement-rattrapage.md](./038-rangement-rattrapage.md)

## En une phrase

Après le rattrapage de propositions de dossier, Mes documents ouvre un bilan nommé : quels Documents ont une proposition (et vers où), lesquels ont échoué — avec un lien pour ouvrir la fiche.

## Contexte

Le bouton posait bien des propositions, mais le seul feedback d’échec était une phrase rouge avec un compte. Les succès étaient silencieux : pastille « À ranger » facilement manquée, confusion avec un rangement déjà appliqué.

## Livré

- Snapshot des éligibles au clic ; à la fin du poll (0 restants ou stall 30 s), diff avec `listARanger` / `listSansRangement`.
- Dialog de bilan : rappel proposition ≠ déplacement ; listes Proposés / Sans proposition ; **Voir À ranger** ; **Ouvrir** sur chaque échec.
- Activation du filtre **À ranger** s’il y a eu au moins une proposition.
- Fiche à la racine sans proposition : **Ranger dans un dossier…** (sélecteur existant) pour tenir la promesse du bilan.
- Helper pur + tests ; `docs/design/components.md` mis à jour.

## Choix

Pas de nouvel endpoint : les listes existantes suffisent. Le dialog reprend le `Modal` Ordo. On n’auto-accepte jamais.

## Suite

- Même pattern de bilan pour **Décrire N documents** si le besoin revient.
