# Tranche 068 — Boîte : ignorer logos et bannières

> **Métadonnées**  
> **Date** — 2026-11-03  
> **Branche** — `feat/boite-filter-chrome`  
> **Issues** — polish hors ticket (suite Boîte)  
> **Références** — [ADR 006](../adr/006-boite-gmail-lecture-seule.md) · [040-boite-relever.md](./040-boite-relever.md)

## En une phrase

Le relevé Gmail n’importe plus les icônes et bannières des mails HTML, seulement les vraies pièces (PDF et photos).

## Livré

- `shouldImportAttachment` : images inline / Content-ID, &lt; 40 Ko, ou nom marketing → écartées ; PDF inchangés.
- Headers MIME lus dans `collectAttachments` (`Content-ID`, `Content-Disposition`).
- Tests unitaires + amendement ADR 006 / glossaire.

## Comment l’expliquer (oral)

« Les newsletters collent des logos en PJ nommées. On les reconnaît : inline, Content-ID, tout petit fichier, ou un nom du type logo. On ne les range pas. Une facture PDF passe toujours. »

## Suite

- Purge manuelle des Documents déjà importés sur le compte perso (prod), puis nouveau relevé.
