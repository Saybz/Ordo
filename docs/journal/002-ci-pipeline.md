# Tranche 002 — Pipeline CI : feature → dev → main

> **Métadonnées**  
> **Date** — 2026-10-08  
> **Branche** — `feat/ci-pipeline-phase1`  
> **Références** — `.github/workflows/ci.yml` · `README.md` (Workflow Git / CI) · suite de [#1](https://github.com/Saybz/Ordo/issues/1)

## En une phrase

Le dépôt adopte un workflow unique : les features entrent dans `dev` via une PR (CI complète + review) ; `main` ne reçoit que des promotions depuis `dev`, avec une CI de vérification.

## Contexte

La première CI (#1) lançait un job unique `check` sur push/PR vers `main` et `dev`. Cela ne disait pas **où** relire le code, ni comment séparer tests, couverture et scan sécu. Le modèle « review sur main » doublait le travail et laissait `dev` non cadré.

## Livré

- Workflow refondu : triggers **`pull_request` vers `dev` et `main`** uniquement
- Jobs parallèles : **`quality`**, **`unit`** (tests + `test:cov` API), **`semgrep`** (OWASP + secrets)
- Scripts root : `check:quality`, `test:unit`, `test:cov`
- Seuil de couverture API sur le code métier (hors `main.ts` et `*.module.ts`) : 80 % lines/statements/functions
- README : diagramme feature → dev → main + protections de branches

## Choix techniques

### Review uniquement sur PR → `dev`

Une seule lecture humaine du diff, au moment où le code entre dans l’intégration.  
**Écarté** — review sur `main` (trop tard) ; review sur les deux portes (double effort).

### Promotion `dev` → `main` sans re-review

`main` reste la vitrine stable. La CI rejoue les mêmes jobs pour confirmer l’intégration ; on ne rediscute pas chaque ligne déjà approuvée sur `dev`.

### Jobs séparés plutôt qu’un seul `check`

Échec plus lisible sur GitHub (rouge = quality vs unit vs sécu). En local, `pnpm check` reste le raccourci DX.

### Semgrep en container officiel

Scan sémantique sans token SaaS obligatoire pour les règles publiques `p/owasp-top-ten` et `p/secrets`.  
**Écarté** — SonarQube self-hosted (trop lourd pour un solo).

### Coverage ciblée

`main.ts` et les modules Nest sont exclus du calcul : ce sont du câblage, pas du métier. Le seuil 80 % tient dès le healthcheck et montera naturellement avec l’auth.

### Pas d’e2e Compose en phase 1

L’API ne parle pas encore à Postgres. L’e2e Docker arrivera après Prisma/auth (#2–#3), sur les PR vers `dev`.

## Problèmes rencontrés

- Couverture globale ~32 % si on inclut bootstrap Nest → exclusion `main.ts` / `*.module.ts` pour un seuil honnête
- PR #1 / workflow `check` encore ouvert au moment de cette tranche : la phase 1 remplace le job unique par `quality` / `unit` / `semgrep` (mettre à jour les required checks GitHub après le premier run vert)

## Pitch oral (entretien)

> On ne pousse pas directement sur `dev` ou `main`. Chaque feature part d’une branche, ouvre une PR vers `dev` : Prettier/lint/types, tests avec coverage, Semgrep, et une review. Quand `dev` est bon, une PR de promotion vers `main` rejoue la CI sans refaire la review. `main` reste ce qu’on démontre.

## Suite

- Merger cette branche dans `dev` (après CI verte), puis promouvoir vers `main` quand `dev` est stable
- Activer les branch protections avec les checks `quality`, `unit`, `semgrep`
- Après Prisma/auth : job e2e Compose sur PR → `dev` ; CodeQL en complément optionnel
