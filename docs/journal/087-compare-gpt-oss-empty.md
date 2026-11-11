# Tranche 087 — Comparaison vide avec gpt-oss

> **Métadonnées**  
> **Date** — 2026-11-11  
> **Branche** — travail local (à PR)  
> **Issues** — bug accueil « À comparer »  
> **Références** — [`031-comparaison-api.md`](./031-comparaison-api.md) · [`084-compare-proposals.md`](./084-compare-proposals.md) · Groq gpt-oss

## En une phrase

Les propositions « À comparer » appelaient bien l’API, mais gpt-oss renvoyait parfois un `content` vide : Ordo affichait « n’a pas pu comparer ».

## Contexte

Sur l’accueil, jusqu’à deux cartes proposent une paire. Le matching est déterministe (pas de LLM). Le clic ouvre `/documents/:id/comparer?avec=…`, qui appelle `POST /documents/:id/comparer`. Une des deux paires échouait de façon intermittente avec le message générique et Relancer.

## Cause

Le modèle `openai/gpt-oss-20b` est un modèle à raisonnement : les tokens de pensée comptent dans le même budget que la réponse. Sans `max_completion_tokens` ni `reasoning_effort: low`, Groq répondait 200 avec `message.content: ""` et tout le texte dans `message.reasoning`. L’API traitait ça comme un échec modèle (502), le web affichait l’erreur rouge.

## Livré

- Helper partagé `ask/llm-chat.ts` : corps chat avec effort bas + plafond pour les modèles type gpt-oss / qwen3 ; lecture du `content` ; secours sur les lignes `écart | …` / `aucune` encore présentes dans `reasoning`.
- Branché sur Comparaison, Ask, Notice, Alerte et Rangement (mêmes appels chat).
- Matching « À comparer » : on n’accepte plus le seul critère « même type récent » — il faut un émetteur commun, un chevauchement titre/résumé, ou une Démarche commune.
- Vue comparaison sans écart : message explicite + **Écarter la proposition** (Redis) + retour fiche.
- **Écarter** : en plus de la paire, l’ancre (`documentA`) est bloquée ~90 j — sinon le matching rattache aussitôt le même Document à un autre partenaire (ex. mutuelle 2025 → 2026) et la carte « revient ».

## Comment l’expliquer (oral)

« Ce n’était pas la proposition qui était fausse : Groq pensait trop longtemps et ne laissait rien dans la case réponse. On a baissé l’effort de raisonnement et réservé assez de tokens pour le texte visible. Et on ne propose plus deux factures sans rien en commun ; si Ordo ne cite aucun écart, on le dit clairement et on peut écarter la carte. »

## Suite

- Ouvrir la PR vers `dev`, puis promo `main` + rebuild API VPS.
