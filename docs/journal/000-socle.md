# Tranche 000 — Socle : monorepo, services locaux et cadrage

> **Métadonnées**  
> **Date** — cadrage 2026-10-07 · journal 2026-10-08  
> **Issues** — aucune à la pose du socle · backlog ensuite [#1](https://github.com/Saybz/Ordo/issues/1) → [#7](https://github.com/Saybz/Ordo/issues/7)  
> **Commits** — monorepo/health · Docker · règles/ADR 001 · skills · glossaire + ADR 002/003 (`385587f`)  
> **Références** — [ADR 001](../adr/001-monorepo.md) · [ADR 002](../adr/002-auth-sessions-redis.md) · [ADR 003](../adr/003-folder-cascade-corbeille.md) · [GLOSSARY.md](../../GLOSSARY.md)

## En une phrase

Ordo est une **bibliothèque de Documents** admin (pas un chatbot, pas d’entité Démarche). Le socle prouve la frontière web/API, un environnement Docker reproductible, et un vocabulaire produit écrit — **avant** auth, upload, OCR ou IA.

## Architecture

```text
apps/web (Next.js :3000)
        │  HTTP (plus tard)
        ▼
apps/api (NestJS :3001) ── packages/shared-types
        │
        ▼  (Compose prêt, pas encore branché au code)
   Postgres · MinIO · Redis
```

## Contexte

Le MVP vise **Accueil** (alertes + récents), **Mes documents**, et **détail** d’un Document. La page Outils PDF est hors MVP.

Avant le métier, trois preuves étaient nécessaires :

1. Frontière claire : le navigateur n’a jamais de clé MinIO.
2. Environnement local identique (Postgres, object storage, Redis).
3. Règles et glossaire réexpliquables à voix haute.

Les features suivent ensuite : une Issue GitHub = une tranche, fermée au merge avec `Closes #<n>`.

## Livré

- **Monorepo pnpm + Turborepo** — `apps/web` (Next.js), `apps/api` (NestJS), `packages/shared-types`
- **Healthcheck** — `GET /health` → `{ "status": "ok" }` via `@ordo/shared-types`
- **Docker Compose** — Postgres 16, Redis 7, MinIO (`bitnamilegacy/minio`)
- **Outillage** — Node 22, Corepack pnpm, `corepack pnpm check` (Prettier, lint, types, tests)
- **Gouvernance** — règles Cursor, skill `ordo-feature`, tracker GitHub Issues
- **Cadrage écrit** — `GLOSSARY.md` + ADR auth Redis + ADR Corbeille/cascade Folder
- **Backlog** — Issues #1 (CI) à #7 (upload MinIO) sur `Saybz/Ordo`

### Volontairement absent

Prisma, auth HTTP, upload, OCR, LLM, UI métier branchée à l’API. Compose expose les services ; l’API ne leur parle pas encore.

## Choix techniques

### Web et API séparés (ADR 001)

Next.js affiche ; NestJS décide (propriétaire, statut, URL signée courte).  
**Écarté** — BFF Next avec accès direct au bucket (secret trop exposé).

### Postgres + MinIO

Métadonnées / droits / statuts en SQL ; octets des PDF dans MinIO.  
**Écarté** — tout en Postgres (`BYTEA`) : fragile dès que les fichiers grossissent.

### Redis dès le Compose (ADR 002)

Sessions serveur (cookie HTTP-only), TTL et révocation simples.  
**Écarté** — JWT stateless ; magic link (dépendance email en local).

Auth prévue : email + mot de passe, self-register, pas de vérif email en MVP, session 7 jours glissante.

### Folders et Corbeille (ADR 003)

Arbre de Folders ; un Document peut appartenir à plusieurs Folders ; liste = liens **directs**.  
Delete Folder = cascade sous-arbre ; Documents exclusifs → soft-delete **30 jours**.  
**Écarté** — hard-delete immédiat ; détacher seulement (UX trompeuse).

### Vocabulaire

- Modèle Prisma = **Document** (pas `File`)
- Pas d’entité **Démarche** — Folders + Favori + vue « À vérifier » (Alertes ouvertes)

## Découpe des features

Règle : **une Issue = une tranche mergeable**, CI verte, `Closes #<n>`.

1. CI (`pnpm check` sur PR)
2. Prisma User / Document / Folder + M2M
3. Auth register / login / logout / me (Redis)
4. CRUD Folder + cascade → Corbeille
5. Job purge 30 jours
6. Alerte + « À vérifier »
7. Upload → MinIO

**Pourquoi cet ordre** — sans User propriétaire, tout endpoint fichier est un trou de sécurité ; sans CI, pas de filet au merge ; upload après auth + modèle ; Alerte hors première migration (pas d’OCR encore).

**Méthode** — `ordo-feature` : proposer l’archi → valider → petits pas → `pnpm check`. Grill + glossaire **avant** le code Prisma.

## Problèmes rencontrés

- Pull `minio/minio` refusé → `bitnamilegacy/minio`
- pnpm global impossible → Corepack
- Docker CLI hors PATH → export `~/Applications/Docker.app/...`
- Installeur `skills` / Node → skills versionnés dans `.cursor/skills/`
- Quota Figma MCP → cadrage via screenshots + grill
- `gh` / Homebrew absents → binaire dans `~/.local/bin` ; Issues #1–#7 créées

## Pitch oral (entretien)

> Ordo, c’est une bibliothèque de documents admin. Le socle sépare Next et Nest pour qu’aucune clé MinIO ne vive dans le front. Postgres pour les métas, MinIO pour les fichiers, Redis pour les sessions. Docker Compose aligne l’environnement. Prisma et l’auth n’ont pas été branchés tant que le healthcheck et les règles n’étaient pas là. Le glossaire fixe Document, Folder, Alerte, Corbeille ; les ADR figent auth Redis et la cascade soft-delete. Ensuite chaque feature est une Issue GitHub fermée au merge avec CI.

## Suite

- Entrées `001+` à chaque fin de tranche (agent)
- Miroir Notion synchronisé depuis `docs/journal/`
- Prochaine implémentation : Issue #1 (CI) ou #2+#3 (Prisma + auth), après validation d’architecture
