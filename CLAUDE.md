# Ordo

Assistant administratif personnel. L'application range les documents, signale ce qui compte, et aide à agir. Les réponses importantes citent le document et la page.

## Périmètre du MVP

Accueil, liste de documents, détail. Bibliothèque de fichiers, alertes, recherche, comparaison.

Absent pour l'instant : page Outils PDF, entité Démarche, auth, upload, OCR, IA.

## Stack

Monorepo pnpm et Turborepo. `apps/web` Next.js. `apps/api` NestJS + Prisma (User, Document, Folder). `packages/shared-types` pour les contrats. Postgres, MinIO et Redis via Docker ; Prisma parle à Postgres, auth Redis et MinIO pas encore branchés.

## Interdits

- Pas de clé de stockage dans le web.
- Le modèle ne lit pas le bucket.
- Pas de secret dans Git.
- Pas de page Outils dans le MVP.

## Agent skills

### Issue tracker

Issues et specs vivent dans GitHub Issues (`Saybz/Ordo`), via `gh`. Voir `docs/agents/issue-tracker.md`.

### Domain docs

Single-context : `GLOSSARY.md` à la racine, ADRs dans `docs/adr/`. Voir `docs/agents/domain.md`.

### Journal de bord

Chaque fin de tranche : entrée impersonnelle dans `docs/journal/` (miroir Notion optionnel). Voir `docs/journal/README.md`.
