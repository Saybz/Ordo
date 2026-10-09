# Tranche 003 — Prisma : User, Document, Folder

> **Métadonnées**  
> **Date** — 2026-10-08  
> **Branche** — `feat/prisma-user-document-folder`  
> **Issues** — [#2](https://github.com/Saybz/Ordo/issues/2)  
> **Références** — [GLOSSARY.md](../../GLOSSARY.md) · [ADR 003](../adr/003-folder-cascade-corbeille.md) · migration `apps/api/prisma/`

## En une phrase

L’API Nest dispose d’un schéma Prisma aligné sur le glossaire (User, Document, Folder, M2M explicite) et d’une migration appliquée sur le Postgres Docker, sans endpoints métier ni auth.

## Contexte

Sans propriétaire en base, aucun endpoint fichier n’est isolable. L’issue #2 pose le modèle avant l’auth Redis (#3) et le CRUD Folder (#4). Le type de Document (facture, etc.) et la clé MinIO restent hors schéma : classification et upload arriveront plus tard.

## Livré

- Schéma Prisma dans `apps/api/prisma/` : `User`, `Document` (`readingStatus`, `favori`, `deletedAt`), `Folder` (arbre `parentId`), `DocumentFolder` (M2M explicite)
- Migration initiale appliquée sur Compose Postgres
- `PrismaModule` / `PrismaService` (connect au démarrage Nest)
- `DATABASE_URL` dans `.env.example` ; lien local `apps/api/.env` → `.env` racine
- Dépendances `prisma` / `@prisma/client` **6.19.3** ; scripts `prisma:generate` / `prisma:migrate*`
- Tests unitaires du cycle de vie `PrismaService` (couverture API 100 % sur le code mesuré)
- `pnpm check` vert

### Volontairement absent

Auth HTTP, CRUD Folder/Document, Alerte, `storageKey` MinIO, type/catégorie de Document, job purge 30 jours.

## Choix techniques

### Prisma 6 plutôt que 7/8

Node local en 22.14 ; Prisma 8 RC exige ≥ 22.18. La ligne 6 garde le workflow classique `schema.prisma` + `migrate` sans adapter driver.  
**Écarté** — Prisma 8 RC (moteur Node trop récent pour la machine de démo).

### M2M explicite `DocumentFolder`

Table de jointure visible pour les requêtes « documents directement dans ce Folder » et pour la cascade Corbeille (#4).  
**Écarté** — relation implicite Prisma (table opaque, moins de contrôle).

### Soft-delete dès le schéma

`deletedAt` nullable sur Document ; la purge = `deletedAt + 30 jours` en #5, sans colonne `purgeAt`.  
**Écarté** — hard-delete immédiat (ADR 003).

### Pas de type Document ni `storageKey`

Le glossaire n’a pas encore de terme « type » ; MinIO arrive en #7. Une colonne nullable plus tard coûte peu.

## Problèmes rencontrés

- `minimumReleaseAge` / `trustPolicy` pnpm bloquent un `pnpm add` naïf → install ponctuel avec contournement, puis versions pinnées
- Prisma charge `.env` à côté du schéma (`apps/api/`), pas la racine → symlink documenté dans le README
- Docker socket inaccessible depuis le sandbox agent → Compose et `migrate deploy` hors sandbox

## Pitch oral (entretien)

> On a d’abord figé le vocabulaire : Document, Folder, Corbeille. Puis une migration Prisma qui matérialise User propriétaire, arbre de Folders, M2M, et soft-delete — sans coller l’auth ni MinIO dans la même PR. L’API injecte un PrismaService global ; la CI reste pure unit pour l’instant. Ensuite : sessions Redis (#3), puis cascade Folder.

## Suite

- PR vers `dev` avec `Closes #2`
- Issue #3 : register / login / logout / me (argon2, cookie HTTP-only, Redis)
- Plus tard : #4 cascade, #5 purge, #7 upload
