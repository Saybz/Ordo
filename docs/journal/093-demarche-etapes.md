# Tranche 093 — Démarche : étapes ordonnées

> **Métadonnées**  
> **Date** — 2026-11-11  
> **Issues** — polish hors ticket (suivi Démarche)  
> **Références** — [`092-demarche-suivi.md`](./092-demarche-suivi.md), ADR 005, glossaire **Étape**

## En une phrase

La prochaine action d’une Démarche n’est plus un champ libre : c’est la tête d’une file courte d’étapes cochables (plafond 7).

## Contexte

Le `nextAction` unique suffisait pour un geste, pas pour un parcours (CAF, impôts). Une todo app aurait fait dériver Ordo hors bibliothèque.

## Livré

- Modèle `DemarcheStep` (label, position, `doneAt`) ; migration depuis `nextAction` puis drop de la colonne.
- API : créer / cocher / retirer / réordonner sous `/demarches/:id/steps` (+ `…/reorder`).
- `DemarcheSummary.nextAction` **dérivé** = première étape non faite (accueil, liste).
- Fiche : deux colonnes (documents 2/3, étapes 1/3) ; mobile : seule la prochaine visible, « Voir les N autres » pour déplier.
- Glossaire : terme **Étape**.

## Choix

- Pas de date ni d’assigné par étape ; l’échéance reste celle de la Démarche.
- Pas de LLM pour inventer le plan.
- Terminer la Démarche reste un geste utilisateur, indépendant des cases.

## Comment l’expliquer (oral)

« Tu découpes l’objectif en quelques gestes. Ordo montre partout seulement le prochain — celui du haut de la liste encore ouverte. »

## Suite

- Lier une étape à un Document (optionnel).
- Réordonner par glisser-déposer dans l’UI (API déjà là).
