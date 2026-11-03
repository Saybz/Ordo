# Tranche 037 — Rangement proposé : fiche, listes et « À ranger »

> **Métadonnées**  
> **Date** — 2026-10-17  
> **Branche** — `feat/rangement-web`  
> **Issues** — [#74](https://github.com/Saybz/Ordo/issues/74) · carte [#72](https://github.com/Saybz/Ordo/issues/72)  
> **Références** — [GLOSSARY.md](../../GLOSSARY.md) (Rangement proposé) · [036-rangement-api.md](./036-rangement-api.md) · [components.md](../design/components.md)

## En une phrase

La fiche propose un dossier, et l'utilisateur peut l'accepter, en choisir un autre, ou le laisser dans Mes documents.

## Contexte

L'API posait déjà la proposition ([#73](https://github.com/Saybz/Ordo/issues/73)). Sans écran, elle restait invisible. Cette tranche l'affiche et laisse le dernier mot à l'utilisateur.

## Livré

- Import depuis la barre du haut, vers la racine : fenêtre « Ranger ce document » dès l'envoi. Elle dit qu'on peut fermer pendant la lecture. Au bout d'une minute, elle rend la main : la proposition restera sur le Document. Ensuite, le type et la première phrase de la Notice, puis **Ranger**, **Choisir un autre dossier…** (dans la même fenêtre : **Vers**, **Nouveau dossier**, **Ranger ici**) ou **Laisser dans Mes documents**. Fermer garde la proposition. **Ranger** confirme par un bandeau « Rangé dans … » avec **Ouvrir**. L'import depuis un dossier n'ouvre pas cette fenêtre.
- Fiche : « Ranger dans Impôts / 2026 ? ». Si le chemin existe en partie : « Impôts existe déjà. 2026 sera créé. » **Ranger** (même bandeau), **Choisir un autre dossier…**, **Laisser dans Mes documents**. Ce dernier écarte la proposition pour de bon. La croix de la fenêtre d'import ne le fait pas.
- Depuis la fiche, choisir un autre dossier ouvre le sélecteur déjà utilisé par « Déplacer vers… ». **Nouveau dossier** crée le Folder (nom et parent) puis le sélectionne. Déplacer retire la proposition.
- Pastille « À ranger » dans les listes et les récents, à côté de « Nouveau ». Les listes qui l'affichent chargent la proposition avec le Document.
- Accueil : bloc « À ranger », trois lignes au plus (titre et chemin), seulement s'il y en a. **Voir tout** ouvre `/a-ranger`. Pas d'entrée de menu.
- `/a-ranger` : le sous-titre est le chemin proposé. Vide : « Rien à ranger. »

## Choix

Le chemin proposé n'est pas sur `DocumentSummary` : seules la fiche et « À ranger » en ont besoin. Les autres listes reçoivent un booléen `aRanger`, calculé par l'API, pour la pastille. Le web ne décide pas si un Document est à ranger. L'API envoie aussi `aCreer`, le nombre de dossiers en fin de chemin qui n'existent pas : la phrase « existe déjà / sera créé » vient de là.

## Vérification

- `pnpm check`.
- Navigateur, bibliothèque réelle : bloc d'accueil « À ranger » (chemin et « nouveau »), pastille dans les récents, fiche « Ranger dans Assurances ? » avec « Ce dossier sera créé. », sélecteur « Choisir un autre dossier… » et formulaire « Nouveau dossier » (fermé sans déplacer). `/a-ranger` liste le même Document. Vu en mobile (onglets) et en ordinateur (barre latérale). Ranger et Ignorer n'ont pas été cliqués sur ce Document : l'acceptation et l'écartement ont été vérifiés sur l'API avec un compte de test (tranche 036).

## Suite

- Rattrapage des Documents déjà à la racine : [#75](https://github.com/Saybz/Ordo/issues/75).
