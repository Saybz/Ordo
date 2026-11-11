# Tranche 097 — Bilan Ranger : accepter dès la liste

> **Métadonnées**  
> **Date** — 2026-11-11  
> **Issues** — polish hors ticket  
> **Références** — [`077-propose-rangement-bilan.md`](./077-propose-rangement-bilan.md), [`096-library-chrome-density.md`](./096-library-chrome-density.md)

## En une phrase

Après « Proposer un dossier », on accepte depuis le bilan (ligne ou Tout ranger) ; « Voir À ranger » disparaît ; Mes documents garde une pastille **À ranger · N** tant qu’il reste des propositions.

## Contexte

Le bouton Proposer disparaissait à raison une fois les propositions posées. Ouvrir une fiche depuis le bilan fermait le modal ; au retour, plus d’action visible. **Voir À ranger** renvoyait ailleurs alors que le chemin proposé était déjà sous les yeux.

## Livré

- Bilan : **Ranger** par ligne, **Autre…** (même `FolderPicker` que Déplacer, « Ranger ici »), **Tout ranger** en CTA primaire, lien **Voir** avec `?from=/a-ranger`.
- Continuité : pastille **À ranger · N** dans `LibraryOrdoActions` → `/a-ranger`.
- Page `/a-ranger` : **Ranger** / **Autre…** / **Tout ranger**.

## Choix

- Proposer ≠ accepter : deux compteurs distincts (`sansRangement` vs `aRanger`).
- Pas d’endpoint batch : N `POST …/ranger` séquentiels.
- Pas de Ranger inline sur la grille Mes documents (densité).

## Comment l’expliquer (oral)

« Ordo propose d’abord. Dans la fenêtre, tu acceptes tout de suite — un par un ou tout d’un coup. Si tu reviens plus tard, la pastille À ranger te ramène à la file. »

## Suite

Écarter depuis le bilan si le besoin revient ; même pattern d’accept pour le bilan Décrire si un jour on en a un.
