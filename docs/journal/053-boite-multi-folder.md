# Tranche 053 — Plusieurs Boîtes Gmail + dossier cible

> **Métadonnées**  
> **Date** — 2026-10-25  
> **Issues** — polish hors ticket (suite [#79](https://github.com/Saybz/Ordo/issues/79) / [#80](https://github.com/Saybz/Ordo/issues/80), amendement [ADR 006](../adr/006-boite-gmail-lecture-seule.md))  
> **Commits** — à poser  
> **Références** — [GLOSSARY.md](../../GLOSSARY.md) · [components.md](../design/components.md) § Boîte mail

## En une phrase

Un User peut connecter **plusieurs** adresses Gmail ; chaque Boîte dépose ses pièces jointes dans un **Folder** choisi, ou à la racine.

## Contexte

L’ADR 006 imposait une Boîte par User et un dépôt toujours à la racine. Les usages perso / pro demandent plusieurs comptes et un rangement dès l’import.

## Livré

- **Prisma** — `Boite.id` (plus PK `ownerId`), `folderId` SetNull, unique `(ownerId, email)` ; `BoiteMessage` unique par `(boiteId, gmailMessageId)` ; `Document.boiteId` pour l’origine mail
- **API** — `GET /boites` liste ; `PATCH /boites/:id` lie le Folder ; `POST /boites/:id/relever` ; `DELETE /boites/:id` ; OAuth upsert par adresse
- **Web** — grille de cartes + carte pointillée ; sélecteur « Ranger dans » ; relevé / déconnexion par carte
- **Docs** — ADR 006 amendé, glossaire, `components.md`

## Choix

Le message Gmail est mémorisé **par Boîte** : deux comptes qui reçoivent le même forward ne se bloquent pas. Les Documents déjà importés survivent à une déconnexion (`boiteId` SetNull).

## Comment l’expliquer (oral)

« Tu connectes autant de Gmail que tu veux. Sur chaque carte tu choisis le dossier de dépôt — sinon ça tombe dans Mes documents — puis tu releves. »

## Suite

Limite N boîtes si besoin ops ; horodatage relatif du dernier relevé.
