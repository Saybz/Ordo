# Ordo

Assistant administratif personnel. Ce dépôt est le socle : deux applications, trois services locaux, et les règles pour la suite.

```text
apps/web (Next.js, port 3000)
        |
        |  HTTP, plus tard
        v
apps/api (NestJS, port 3001) ---- packages/shared-types
        |
        |  pas encore branché
        v
Postgres    MinIO    Redis
```

## Lancer

Node 22. pnpm passe par Corepack, parce que le lien global dans `/usr/local/bin` demande un droit d'écriture que l'init n'a pas.

```sh
corepack pnpm install
cp .env.example .env
docker compose up -d
corepack pnpm dev
```

- Web : http://localhost:3000
- API : http://localhost:3001/health répond `{ "status": "ok" }`
- Console MinIO : http://localhost:9001

`corepack pnpm check` lance Prettier, lint, types et tests.

## CI

Chaque push et chaque PR sur `main` ou `dev` lance le workflow GitHub Actions **CI** (job `check`) : Node 22, Corepack pnpm, `pnpm install --frozen-lockfile`, puis `pnpm check`. Fichier : `.github/workflows/ci.yml`.

### Protection de `main` (manuel)

Sur un dépôt personnel, la protection de branche se configure dans GitHub :

1. Repo → **Settings** → **Branches** → **Add branch protection rule** (ou Rulesets)
2. Branch name pattern : `main`
3. Activer **Require a pull request before merging** (recommandé)
4. Activer **Require status checks to pass before merging** → sélectionner le check **`check`** (après au moins un run CI réussi, le nom apparaît dans la liste)
5. Optionnel : **Do not allow bypassing the above settings**

Sans cette règle, la CI tourne quand même ; elle n'empêche pas un merge forcé.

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

Pas d'auth, pas d'upload, pas d'OCR, pas d'IA, pas de Prisma, pas de page Outils PDF. Le healthcheck prouve que le socle tourne. La fonctionnalité vient après, une tranche à la fois.
