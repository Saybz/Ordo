# Tranche 111 — Possible doublon après Notice

Date : 2026-11-27  
Issues : [#165](https://github.com/Saybz/Ordo/issues/165)

## Résumé

Après la Notice, Ordo peut suspecter qu’un autre Document est le même papier. La fiche montre l’autre (consultable), avec écarter ou Corbeille. Les factures mensuelles (dates / montants différents) ne déclenchent pas.

## Contexte

L’empreinte SHA-256 couvre les octets identiques (Boîte). Un rescan ou un PDF régénéré a une empreinte différente mais les mêmes faits. « À comparer » reste pour les écarts utiles, pas pour « un de trop ».

## Livré

- Matching strict : même type + émetteur + date/période **et** montant (déterministe)
- `PossibleDoublon` ; évaluation après pose de Notice
- `DocumentDetail.possibleDoublon` + `POST …/doublon/ecarter`
- Bandeau fiche : Voir l’autre / Ce n’est pas un doublon / Mettre celui‑ci à la corbeille
- Même `contentHash` ou variante outil → pas de suspicion (Copie)

## Comment l’expliquer (oral)

« Si Ordo lit deux fois le même avis — même date, même montant — il te le dit sur la fiche et te montre l’autre. Deux factures EDF de mois différents, il se tait. »
