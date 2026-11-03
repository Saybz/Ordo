# Tranche 063 — VPS : Compose prod, Caddy, purge

> **Métadonnées**  
> **Date** — 2026-11-02  
> **Branche** — `dev`  
> **Issues** — [#95](https://github.com/Saybz/Ordo/issues/95)  
> **Références** — [`docs/ops/vps.md`](../ops/vps.md) · [`docker-compose.prod.yml`](../../docker-compose.prod.yml)

## En une phrase

Ordo peut tourner sur le VPS en conteneurs : Caddy termine le HTTPS, Next reverse-proxifie l’API, Postgres/Redis/MinIO restent sur le réseau Docker privé.

## Livré

- Dockerfiles multi-stage `apps/api` (migrate + Nest, `USER nestjs`) et `apps/web` (`output: 'standalone'`, `USER nextjs`).
- `docker-compose.prod.yml` : postgres, redis, minio, api, web, caddy, cron purge ; **aucun** port data public.
- `deploy/Caddyfile` + `deploy/purge-entrypoint.sh`.
- `.env.production.example` (`SESSION_COOKIE_SECURE`, `ORDO_DOMAIN`, secrets placeholder).
- Runbook : premier deploy, DNS, MAJ, Ollama optionnel.

## Hors scope (#95)

Deuxième stack démo, mode démo app, Ollama automatisé dans Compose.

## Comment l’expliquer (oral)

« Sur le VPS, Caddy prend 443 et envoie vers Next ; Next parle à Nest en interne via /ordo-api ; la base et MinIO ne sont pas joignables depuis Internet. »
