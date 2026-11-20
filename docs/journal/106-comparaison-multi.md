# Tranche 106 — Comparaison multi-documents, focus, Démarche

Date : 2026-11-20

## Résumé

Comparer 2 à 4 Documents avec matrice responsive, focus optionnel, entrée depuis une Démarche, et prompt élargi (CV / langues, pas seulement montants).

## Contexte

La Comparaison était figée à deux colonnes (`first` / `second`) et un prompt « admin ». Les parcours mutuelles / CV / Démarche demandaient N docs, un objectif libre, et un message d’échec moins opaque.

## Fait

### Contrat

- Glossaire : 2–4 Documents ; focus court optionnel
- `COMPARISON_MIN/MAX_DOCUMENTS`, `COMPARISON_FOCUS_MAX`, `sanitizeComparisonFocus`
- Lignes : `sides[]` (même ordre que `documents[]`)
- API : `documentIds` (1–3 autres) + `focus?`

### API / modèle

- Parse N paires valeur/page ; pages textuelles du Document acceptées pour citation
- Prompt : admin **et** CV (langues, formation, expérience) ; priorité au focus
- Extraits : recherche sur faits pairs + focus (mots nettoyés, try/catch SQL) ; secours premières pages
- Timeout allongé selon le nombre de docs
- Réponse modèle illisible → `lines: []` (plus de 502 opaque)

### Web

- Picker fiche : parcours dossiers (comme Déplacer) + multi + champ « Sur quoi comparer ? »
- Picker Démarche : liste plate des docs de la Démarche ; bouton **Comparer…** dès 2 docs
- URL : `?avec=` répété + `?focus=` ; `?from=` Démarche
- Vue : matrice sticky + scroll H (`lg+`) ; cartes empilées mobile ; Relancer si vide

## Choix

- Plafond 4 : lisibilité + coût LLM
- Propositions « À comparer » / Demander : restent des **paires**
- Soft-fail parse plutôt que 502 quand le modèle a répondu hors format

## Comment l’expliquer (oral)

« Tu coches jusqu’à quatre papiers déjà décrits, tu peux dire en une phrase sur quoi comparer — langues, cotisations… — et Ordo aligne des écarts cités par page. Depuis une démarche, tu choisis parmi les docs de la démarche. »

## Suite

- Qualité LLM sur 3–4 CV à surveiller en prod
- Demander multi-cibles Comparer si le besoin revient
