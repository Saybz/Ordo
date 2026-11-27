# Tranche 110 — Boîte : toast « Voir l’existant »

Date : 2026-11-27  
Issues : [#163](https://github.com/Saybz/Ordo/issues/163)

## Résumé

Quand un relevé n’importe rien parce que les pièces ont la même empreinte qu’un Document déjà là, le toast propose **Voir l’existant** vers cette fiche.

## Contexte

Fix 1 (mémoire durable) et fix 2 (SHA-256) couvrent les doublons réels. Une file « possibles doublons » sur nom/taille aurait fait trop de bruit. L’étape 3 se limite à rendre le skip actionnable.

## Livré

- `BoiteReleve.skippedDuplicateDocumentId` (premier Document matché au skip)
- `/boite` : action toast **Voir l’existant** si `imported === 0` et id présent
- ADR 006 / glossaire / design toast

## Comment l’expliquer (oral)

« Ordo a reconnu le fichier : il ne le redépose pas, et tu peux ouvrir celui qui est déjà dans la bibliothèque d’un tap. »
