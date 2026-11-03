# Ordo

Assistant administratif personnel : une bibliothèque de documents qui signale ce qui compte. Deux applications, trois services locaux, et les règles pour la suite. Périmètre livré et à venir : [`CLAUDE.md`](./CLAUDE.md).

```text
apps/web (Next.js, port 3000)
        |
        |  HTTP + cookie de session
        v
apps/api (NestJS + Prisma + auth, port 3001) ---- packages/shared-types
        |
        |  Postgres (Prisma) · Redis (sessions) · MinIO (fichiers)
        v
Postgres    MinIO    Redis
```

## Lancer

Node 22. pnpm passe par Corepack, parce que le lien global dans `/usr/local/bin` demande un droit d'écriture que l'init n'a pas.

```sh
corepack pnpm install
cp .env.example .env
ln -sf ../../.env apps/api/.env
docker compose up -d
corepack pnpm --filter @ordo/api prisma:migrate:deploy
corepack pnpm dev
```

Prisma lit `apps/api/.env` (d’où le lien vers le `.env` racine, gitignored).  
Next lit `apps/web/.env.local` pour `NEXT_PUBLIC_*` : `ln -sf ../../.env apps/web/.env.local` (même fichier racine).

- Web : http://localhost:3000
- API : http://localhost:3001/health répond `{ "status": "ok" }`
- Test Mac + téléphone (même Wi‑Fi) : `WEB_ORIGIN=http://localhost:3000,http://<ip>:3000` (IP LAN actuelle), `NEXT_PUBLIC_API_URL=http://127.0.0.1:3001` (cible locale du proxy Next → Nest), lien `apps/web/.env.local` → `.env` racine, redémarrer `pnpm dev`. Mac : `http://localhost:3000` ; téléphone : `http://<ip>:3000`. Le navigateur appelle `/ordo-api` same-origin (cookie valide sur les deux).
- Auth : `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` (cookie HTTP-only Redis)
- Console MinIO : http://localhost:9001

`corepack pnpm check` lance Prettier, lint, types et tests.  
`check:quality` = format + lint + types. `test:unit` / `test:cov` = tests et couverture API.

## Workflow Git

```text
feat/…  ──PR (+ CI + review)──►  dev  ──PR promote (CI verify)──►  main
```

1. Brancher depuis `dev` : `feat/<issue>-<slug>`
2. Ouvrir une **PR vers `dev`** : c’est le garde-fou (CI + review du code)
3. Quand `dev` est prêt : **PR `dev` → `main`** pour promouvoir (CI de vérification, pas de re-review ligne à ligne)

`main` = snapshot stable (démo / entretien). `dev` = intégration déjà relue.

## CI

Chaque **pull request** vers `dev` ou `main` lance le workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) :

| Job       | Rôle                                                       |
| --------- | ---------------------------------------------------------- |
| `quality` | Prettier, lint, typecheck                                  |
| `unit`    | Tests monorepo + couverture API (seuil sur le code métier) |
| `semgrep` | Scan sémantique (OWASP Top 10 + secrets)                   |

La review humaine et les propositions d’amélioration se font sur les **PR vers `dev`**.

### Protection des branches (manuel)

Repo → **Settings** → **Branches** (ou Rulesets) :

**`dev`**

1. Require a pull request before merging
2. Require status checks : `quality`, `unit`, `semgrep` (après un premier run vert)

**`main`**

1. Require a pull request before merging (depuis `dev`)
2. Require status checks : `quality`, `unit`, `semgrep`
3. Pas de push direct

Sans ces règles, la CI tourne quand même ; elle n’empêche pas un merge forcé.

Docker Desktop est installé dans `~/Applications/Docker.app`. Son binaire n'est pas dans le `PATH` tant que l'application n'a pas créé le lien système. En attendant :

```sh
export PATH="$HOME/Applications/Docker.app/Contents/Resources/bin:$PATH"
```

L'image `minio/minio` n'est plus publique. Le fichier Compose utilise `bitnamilegacy/minio`, le même serveur MinIO.

## Pourquoi séparer le web et l'API

Le web est ce que le navigateur télécharge. L'API est le seul processus qui a le droit de lire un fichier. Les mélanger mettrait une clé de stockage dans un code public.

## Pourquoi Postgres ne stocke pas les fichiers

Postgres garde les métadonnées, les droits, les statuts. MinIO garde les octets. Un PDF de plusieurs mégaoctets n'a rien à faire dans une ligne SQL, et le backup des deux n'a pas le même rythme.

## Pourquoi Docker dès le début

Postgres, MinIO et Redis doivent être les mêmes chez toi et plus tard en revue. `docker compose up -d` recrée cet environnement sans installation manuelle de chaque serveur.

## Pourquoi des règles Cursor

Les règles dans `.cursor/rules/` rappellent les interdits à chaque session : pas de secret, pas d'accès direct au stockage depuis le web, expliquer le changement. Le skill `.cursor/skills/ordo-feature/` impose de proposer l'architecture avant de coder une fonctionnalité.

## Ce qui est volontairement absent

Pas d'IA, pas d'entité Démarche, pas de page Outils PDF. Chaque fonctionnalité arrive en tranche, avec son ticket et son entrée dans [`docs/journal/`](./docs/journal/README.md).
