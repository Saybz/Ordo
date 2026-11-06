# Tranche 080 — Durcissement prod + garde-fous démo

> **Métadonnées**  
> **Date** — 2026-11-06  
> **Branche** — (locale)  
> **Références** — [`docs/ops/vps.md`](../ops/vps.md) · [`docs/ops/backup.md`](../ops/backup.md) · suite sécurité démo

## En une phrase

La démo publique est bornée (session courte, quota LLM, pas de mutation de bibliothèque) ; la prod documente fail2ban, backups chiffrés et rotation de secrets.

## Contexte

Les documents perso étaient déjà isolés par `ownerId` et MinIO non exposé. Restait à durcir le **compte démo partagé** (abus LLM, vandalisme) et l’**ops** (fail2ban, backups hors machine, 2ᵉ clé SSH, `PURGE_SECRET`).

## Livré

1. **fail2ban** : confirmé actif sur le VPS (`sshd`) ; checklist runbook cochée.
2. **Quota LLM démo** : `DemoLlmQuotaService` (Redis, `DEMO_LLM_DAILY_LIMIT`, défaut 40/jour) sur Ask / propose / Comparer.
3. **Écritures démo** : `assertDemoAllowsWrite` étendu (docs, dossiers, corbeille, démarches, alertes, rattrapage / décrire / relire). Lecture + ouvrir + ranger/écarter + Ask/Comparer restent possibles.
4. **TTL démo** : `DEMO_SESSION_TTL_SECONDS` (défaut 2 h) ; payload session Redis `{ u, t }` pour glisser le bon TTL au `touch`.
5. **Backups** : `deploy/backup-ordo.sh` + `docs/ops/backup.md` (age ou openssl, cron, `scp` hors VPS).
6. **Secrets** : `PURGE_SECRET` régénéré sur le VPS ; procédure 2ᵉ clé SSH et rotation dans le runbook. `DEMO_*` ajoutés au `.env` prod.

Hors tranche (plus tard) : stack démo isolée (`demo.`) ; chiffrement objet au repos.

## Comment l’expliquer (oral)

« La démo, c’est un bac à sable public : tu peux demander et comparer un peu, mais tu ne casses pas la biblio et tu ne brûles pas le LLM. Mes vrais fichiers restent derrière mon login, et on a un plan de backup chiffré hors serveur. »

## Suite

- Brancher le cron backup dès qu’une clé `age` (ou passphrase) est prête sur le Mac.
- Ajouter la 2ᵉ clé SSH depuis un second appareil.
- Promo `dev` → `main` + redeploy pour activer TTL / quota / gardes API.
