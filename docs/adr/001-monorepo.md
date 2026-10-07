# ADR 001 — Monorepo TypeScript, web et API séparés

## Contexte

Ordo a un écran et un traitement de fichiers. Les deux évoluent ensemble, mais n'ont pas les mêmes risques : le web est public, l'API touche aux documents.

## Décision

Un seul dépôt pnpm. Next.js sert l'interface. NestJS sert l'API. Les types partagés vivent dans `packages/shared-types`. Docker lance Postgres, MinIO et Redis sur la machine.

## Conséquences

Le web ne peut pas importer un client MinIO sans que la revue le voie. On explique en entretien trois processus, pas un serveur qui fait tout. Le coût est deux applications à démarrer, via `pnpm dev`.
