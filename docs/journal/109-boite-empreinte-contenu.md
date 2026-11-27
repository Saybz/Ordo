# Tranche 109 — Boîte : empreinte contenu, skip doublons

Date : 2026-11-26  
Issues : [#163](https://github.com/Saybz/Ordo/issues/163)

## Résumé

À l’import mail, Ordo calcule un SHA-256 du fichier. Si un Document actif du même User a déjà cette empreinte, la pièce n’est pas redéposée. Le toast de relevé le dit.

## Contexte

Suite du fix mémoire (#108) : un même PDF peut arriver sous un autre `gmailMessageId` (renvoi, forward). L’ID Gmail ne suffit pas.

## Livré (fix 2)

- `Document.contentHash` (nullable ; docs anciens restent sans hash)
- Pose du hash à chaque `upload` / `createFromBuffer`
- `findActiveByContentHash` ; skip dans `importMessage` Boîte
- `BoiteReleve.skippedDuplicates` + libellé toast sur `/boite`

## Suite

- Toast **Voir l’existant** (tranche 110) — file « quasi-similaire » écartée
- Backfill hash optionnel pour les Documents déjà en base (job / à la lecture)

## Comment l’expliquer (oral)

« Même fichier, autre mail : Ordo reconnaît l’empreinte et ne le redépose pas ; il te le dit en une phrase après Relever. »
