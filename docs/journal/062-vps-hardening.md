# Tranche 062 — VPS : durcissement machine

> **Métadonnées**  
> **Date** — 2026-11-02  
> **Branche** — `dev`  
> **Issues** — préparation [#95](https://github.com/Saybz/Ordo/issues/95)  
> **Références** — [`docs/ops/vps.md`](../ops/vps.md)

## En une phrase

Le VPS Ubuntu est prêt pour Ordo : SSH par clé, pare-feu 22/80/443, Docker + Compose ; l’app elle-même attend encore Compose prod (#95).

## Contexte

Objectif hybride : un VPS perso (Ollama, 0 €/requête LLM), démo recruteur plus tard. Avant tout deploy : durcir la machine sans installer Node/Postgres sur l’hôte.

## Livré (ops machine)

- Runbook [`docs/ops/vps.md`](../ops/vps.md) : interface (OVH vs Terminal), checklist, commandes.
- Sur le VPS (fait avec le propriétaire) : apt + unattended-upgrades, clé ed25519, root/mdp SSH coupés, ufw, Docker Engine 29 + Compose v5.

## Pas encore

- Dockerfiles web/api, `docker-compose.prod.yml`, Caddy, `.env.production.example`, cron purge (#95).
- DNS `ordo.…`, Ollama, stack démo.

## Comment l’expliquer (oral)

« On a préparé le VPS comme une boîte vide sécurisée : on n’entre plus qu’avec une clé, le pare-feu ne laisse que SSH et le futur HTTPS, Docker est prêt. Ordo arrivera en conteneurs, pas installé à même le système. »

## Suite

- [#95](https://github.com/Saybz/Ordo/issues/95) : Compose prod + Caddy + premier `up`.
- Promo `main` (#98) quand CI quality est verte.
