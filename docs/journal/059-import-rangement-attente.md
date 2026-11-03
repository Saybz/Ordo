# Tranche 059 — Fenêtre d’import : attente Ordo lit

> **Métadonnées**  
> **Date** — 2026-10-27  
> **Branche** — `dev`  
> **Issues** — polish hors ticket  
> **Références** — [`docs/design/components.md`](../design/components.md) (Rangement proposé) · [`037-rangement-fiche.md`](./037-rangement-fiche.md)

## En une phrase

Après un import à la racine, la fenêtre « Ranger ce document » montre clairement qu’Ordo lit le fichier : logo animé, titre d’état, texte rassurant, et Fermer tout de suite.

## Contexte

L’état d’attente n’était que du texte plat sous le nom de fichier. Pas de marque, hiérarchie faible, sensation « froide » pendant la lecture. Le produit a déjà `OrdoLoader` (même mécanique que Demander).

## Livré

- Attente centrée : `OrdoLoader` · « Ordo lit ce document » · « pour proposer un dossier » · titre fichier tertiary · réassurance · **Fermer**.
- Timeout (1 min) : marque figée · « La lecture prend plus de temps » · proposition sur le document · **Fermer**.
- Poll prolongé tant que `en_analyse`, ou `prêt` sans proposition (jusqu’au timeout), pour éviter un flash « aucun dossier ».
- `components.md` aligné.

## Comment l’expliquer (oral)

« Tu importes un PDF à la racine : la fenêtre dit qu’Ordo lit, avec le logo qui tourne. Tu peux fermer tout de suite ; quand c’est prêt, tu ranges dans le dossier proposé. »

## Suite

- Fermeture anticipée → toast `« … » ajouté dans Mes documents` + Ouvrir : [060](./060-import-fermeture-toast.md).
