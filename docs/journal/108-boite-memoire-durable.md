# Tranche 108 — Boîte : mémoire durable après déco/reco

Date : 2026-11-26  
Issues : [#163](https://github.com/Saybz/Ordo/issues/163)

## Résumé

Les messages Gmail déjà relevés ne sont plus effacés quand on déconnecte la Boîte. Reconnecter la même adresse puis Relever ne réimporte plus ces pièces.

## Contexte

`disconnect` supprimait la Boîte **et** les `BoiteMessage` (CASCADE). Après OAuth à nouveau, les mêmes `gmailMessageId` apparaissaient « neufs » → doublons dans la bibliothèque.

## Livré (fix 1)

- Schéma : `BoiteMessage.email` ; unique `(ownerId, email, gmailMessageId)` ; `boiteId` nullable, `ON DELETE SET NULL`
- `relever` filtre et mémorise par adresse, pas seulement par id de Boîte
- `disconnect` ne touche plus aux messages vus
- `complete` (reconnect) rattache les messages orphelins (`boiteId` null) à la Boîte recréée
- Glossaire + ADR 006 amendés ; issue #163 pour la feuille de route (hash contenu, UX review)

## Suite (#163)

- Empreinte fichier à l’import mail (renvois / autre message ID)
- Toast « N déjà présents, ignorés » + file de review seulement si doute

## Comment l’expliquer (oral)

« Quand tu débranches Gmail, Ordo oublie le jeton mais se souvient des mails déjà relevés pour cette adresse. Tu reconnectes : il ne redépose pas les mêmes pièces. »
