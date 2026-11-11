# Tranche 089 — Rangement : pré-match, snap et raison

> **Métadonnées**  
> **Date** — 2026-11-11  
> **Branche** — travail local  
> **Issues** — polish hors ticket  
> **Références** — [#74](https://github.com/Saybz/Ordo/issues/74) · [#75](https://github.com/Saybz/Ordo/issues/75)

## En une phrase

Les propositions « À ranger » collent d’abord à un dossier existant (type, émetteur, année), n’inventent plus d’arborescence inutile, et affichent pourquoi ce chemin.

## Contexte

Le LLM proposait souvent un chemin plausible mais neuf (« Impôts / 2026 / Avis ») alors qu’un Folder proche existait déjà. Écarter une mauvaise proposition ne bloquait que ce Document : le même type pouvait revenir sur le même mauvais chemin.

## Livré

- **Pré-match déterministe** (`match-rangement`) : score sur type → famille, émetteur, année, overlap de tokens ; si assez net, aucun appel modèle.
- **Snap + limite** : après le LLM, recolle la casse des Folders ; au plus un niveau neuf (année ou émetteur déjà vu sous ce parent) ; sinon reste sur l’existant.
- **Habitudes** : les derniers Documents rangés (type Notice → chemin) sont passés au prompt ; consigne « aucun » si hésitation.
- **Raison** : colonne optionnelle `Rangement.reason`, exposée dans `DocumentRangement`, affichée sur le bandeau fiche (tooltip sur l’accueil).
- **Écarter soft** : Redis `type|chemin` (+ racine) ~90 j, pour ne pas reproposer le même mauvais Folder à d’autres Documents du même type.

## Comment l’expliquer (oral)

« On range d’abord comme toi : même type, même dossier. Le modèle ne crée un sous-dossier que s’il y a vraiment une année ou un fournisseur déjà dans ton arbre. Et on te dit pourquoi. »

## Suite

- Migrer `reason` en local / VPS (`prisma migrate`).
- PR vers `dev` quand la tranche est validée.
