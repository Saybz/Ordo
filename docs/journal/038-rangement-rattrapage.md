# Tranche 038 — Rangement proposé : rattrapage

> **Métadonnées**  
> **Date** — 2026-10-17  
> **Branche** — `feat/rangement-web`  
> **Issues** — [#75](https://github.com/Saybz/Ordo/issues/75) · carte [#72](https://github.com/Saybz/Ordo/issues/72)  
> **Références** — [036-rangement-api.md](./036-rangement-api.md) · [037-rangement-fiche.md](./037-rangement-fiche.md)

## En une phrase

Les documents déjà à la racine, prêts et décrits, reçoivent une proposition de dossier à la demande.

## Contexte

La proposition naissait seulement à la fin d'une lecture. Un document déjà prêt, ou une lecture dont le modèle avait échoué, restait à la racine sans question. Le rattrapage des notices montrait déjà le geste : un bouton, une file, pas un passage en force.

## Livré

- `GET /documents/sans-rangement` : prêts du User, à la racine, avec une Notice, sans ligne de rangement.
- `POST /documents/rangements/rattraper` : lance une proposition pour chacun et répond tout de suite avec le nombre. Le modèle reste limité à deux appels à la fois.
- Une proposition écartée a déjà une ligne : elle n'est pas relancée.
- Mes documents : **Proposer un dossier**, ou « pour N documents ». Pendant l'attente, « Proposition en cours… ». Si le nombre ne baisse plus, le bouton dit combien n'ont pas reçu de dossier.

## Choix

Le bouton ne range pas. Il pose la même proposition que la lecture, et l'utilisateur la voit sur la fiche, à l'accueil et dans « À ranger ». Le web ne choisit pas qui est éligible : il affiche le compte rendu par l'API.

## Vérification

- Tests du filtre (prêt, racine, Notice, aucune ligne) et du compteur renvoyé.
- Le bouton n'apparaît que lorsque ce compteur est supérieur à zéro.

## Suite

- Phase 6 : relever les pièces jointes d'une boîte mail.
