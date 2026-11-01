# Tranche 060 — Toast à la fermeture anticipée d’import

> **Métadonnées**  
> **Date** — 2026-10-27  
> **Branche** — `dev`  
> **Issues** — polish hors ticket  
> **Références** — [`059-import-rangement-attente.md`](./059-import-rangement-attente.md) · [`docs/design/components.md`](../design/components.md)

## En une phrase

Fermer la fenêtre « Ranger ce document » pendant la lecture affiche un bandeau : document ajouté dans Mes documents, avec **Ouvrir**.

## Livré

- `ImportRangementDialog` : Fermer / × / scrim en attente → `« {titre} » ajouté dans Mes documents` + **Ouvrir**.
- Pas de second bandeau après « Rangé dans… » ; garde anti double-`onClose` du `<dialog>`.
- `components.md` aligné.

## Comment l’expliquer (oral)

« Tu fermes pendant qu’Ordo lit : le bandeau te dit que le fichier est bien dans Mes documents, et tu peux l’ouvrir tout de suite. »
