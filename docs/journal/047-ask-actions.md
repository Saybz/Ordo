# Tranche 047 — Demander : actions proposées

> **Métadonnées**  
> **Date** — 2026-10-23  
> **Branche** — (travail en cours)  
> **Issues** — [#92](https://github.com/Saybz/Ordo/issues/92)  
> **Références** — [`GLOSSARY.md`](../../GLOSSARY.md) (Action proposée) · [`docs/design/components.md`](../design/components.md)

## En une phrase

Depuis Demander, Ordo peut proposer une action du catalogue (comparer, créer une démarche), avec résumé, choix de documents si besoin, et confirmation avant tout effet.

## Livré

- `POST /ask/actions/propose` et `POST /ask/actions/confirm` (token Redis one-shot, 5 min).
- Intent déterministe (`parseAskIntent`) : pas de LLM pour classer — fiable et gratuit.
- Contexte de page (`doc=` / fiche Document) pour résoudre « ce document ».
- Recherche documentaire pour les cibles de comparaison ; picker si plusieurs candidats.
- UX : cartes **Action proposée**, **À préciser**, **Réponse** — Confirmer / Annuler explicites.
- Glossaire + inventaire design mis à jour.

## Choix techniques

- Endpoints séparés de `POST /ask` pour ne pas casser la Q&A citée.
- Confirm comparer → redirect vers la vue comparaison existante (pas de double pipeline LLM).
- Confirm démarche → `DemarchesService.create` (+ `addDocument` si fiche liée).
- Catalogue fermé uniquement : pas d’agent libre.

## Comment l’expliquer (oral)

« Tu dis “compare ce document avec un autre devis”. Ordo voit que tu es sur une fiche, cherche les devis, te montre un résumé, et n’ouvre la comparaison qu’après ton OK. »

## Suite

- Rate limit / quota IA (tranche VPS / démo).
- Élargir le catalogue (ranger, ajouter à une démarche existante) si le flux tient.
