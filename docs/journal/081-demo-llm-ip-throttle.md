# Tranche 081 — Rate-limit IP Ask / Comparer (démo)

> **Métadonnées**  
> **Date** — 2026-11-06  
> **Branche** — (locale)  
> **Références** — [`080-prod-hardening-demo.md`](./080-prod-hardening-demo.md) · [`docs/ops/vps.md`](../ops/vps.md)

## En une phrase

La démo borne aussi les rafales Ask / Comparer **par IP** (Redis), en plus du plafond journalier partagé.

## Contexte

Le quota jour (`DEMO_LLM_DAILY_LIMIT`) empêche de vider le LLM sur la journée, mais un script peut encore consommer les 40 appels en quelques secondes. Sans 2ᵉ stack, le levier restant est un **throttle court par adresse**.

## Livré

- `DemoLlmIpThrottleService` : Redis `demo-llm-ip:{ip}`, défaut **8 / 60 s** (`DEMO_LLM_IP_LIMIT`, `DEMO_LLM_IP_WINDOW_SECONDS`) ; ignoré pour `role=perso`.
- Branché sur `POST` Ask, propose, et Comparer (avant le quota jour).
- `clientIp` partagé (`http/client-ip.ts`) avec le throttle `POST /auth/demo`.
- Docs : `.env.production.example`, tableau garde-fous dans `docs/ops/vps.md`.

## Comment l’expliquer (oral)

« En démo tu as un budget LLM du jour, et en plus tu ne peux pas spammer depuis la même IP : au-delà de quelques demandes par minute, l’API répond 429. »

## Suite

- Promo + redeploy ; ajouter les deux variables sur le VPS (sinon défauts code).
- Optionnel ensuite : forcer Groq-only pour `role=demo`.
