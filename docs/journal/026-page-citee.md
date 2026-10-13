# Tranche 026 — Ouvrir la page citée

> **Métadonnées**  
> **Date** — 2026-10-13  
> **Branche** — `feat/document-preview`  
> **Issues** — [#53](https://github.com/Saybz/Ordo/issues/53)  
> **Références** — [GLOSSARY.md](../../GLOSSARY.md) (Document, Alerte) · [025-apercu-document.md](./025-apercu-document.md)

## En une phrase

Une page citée dans une réponse ou une recherche ouvre la fiche à cette page.

## Contexte

L'aperçu lit déjà `?page=`. Une Alerte s'en servait. « Demander à Ordo » ouvrait la fiche sans page, et « Page N » d'un résultat de recherche était du texte.

## Livré

- Sur une carte de réponse, le titre ouvre la première page citée de ce Document. « Page N » et l'extrait ouvrent la page de ce passage. Le `[n]` de la réponse reste un ancrage vers le passage, sur la page Demander.
- La carte n'est plus un seul lien : un lien ne peut pas en contenir un autre.
- Dans « Mes documents », « Page N » ouvre la même adresse. L'extrait reste du texte. La ligne du Document ouvre toujours la fiche sans page.

Pas de nouvel endpoint. L'adresse vient de `documentPageHref`, déjà couverte par le test de l'aperçu.

## Vérification

- Un PDF de trois pages, compte Camille. La page 2 dit qu'il reste 40 euros à payer avant le 2 mai 2026. La lecture pose une Alerte urgente sur cette page : « Reste à payer 40 euros avant le 2 mai ».
- Depuis l'accueil, « Page 2 » ouvre la fiche en « 2 / 3 », avec le texte de la page 2.
- La recherche « xylophonecitation » (mot de la page 3) affiche « Page 3 ». Ce lien ouvre « 3 / 3 ».
- La question « Quel montant reste a payer sur la facture citation ? » répond 40 euros. Le `[1]` descend au passage. Le titre, « Page 2 » et l'extrait ouvrent `?page=2`.
- 375, 768 et 1280 : pas de défilement horizontal sur la fiche, la recherche et Demander.

## Suite

- [#53](https://github.com/Saybz/Ordo/issues/53) reste ouverte tant que la branche n'est pas dans `dev`.
