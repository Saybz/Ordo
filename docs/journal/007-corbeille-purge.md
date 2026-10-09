# Tranche 007 — Job destruction Corbeille 30 jours

> **Métadonnées**  
> **Date** — 2026-10-09  
> **Branche** — `feat/corbeille-purge`  
> **Issues** — [#5](https://github.com/Saybz/Ordo/issues/5)  
> **Références** — [ADR 003](../adr/003-folder-cascade-corbeille.md) · [GLOSSARY.md](../../GLOSSARY.md) · suite de [#7](https://github.com/Saybz/Ordo/issues/7)

## En une phrase

L’API peut purger définitivement les Documents soft-supprimés depuis plus de 30 jours : objet MinIO puis ligne Postgres, déclenché manuellement (ou par cron) via un secret partagé.

## Contexte

La cascade Folder (#4) pose `deletedAt`. L’upload (#7) pose `storageKey`. Sans job, la Corbeille ne se vide jamais. ADR 003 fixe la rétention à 30 jours ; pas de colonne `purgeAt`.

## Livré

- `CorbeillePurgeService` : candidats `deletedAt <= now - retention` ; `deleteObject` puis hard-delete Document
- `POST /internal/corbeille/purge` protégé par `X-Ordo-Purge-Secret` (`PURGE_SECRET`) — pas de SessionGuard user
- `CORBEILLE_RETENTION_DAYS` (défaut 30) dans `.env.example`
- Réponse `{ purged, failed }` ; logs d’échec sans dump de clé
- Tests unitaires sélection / purge / échec MinIO / guard secret
- Collection Insomnia dédiée `docs/insomnia/ordo-corbeille-purge.json`

### Volontairement absent

`@nestjs/schedule` (cron OS / Compose qui POST l’endpoint), UI Corbeille, restore, Alerte (#6).

## Choix techniques

### Secret d’ops, pas cookie User

La purge est globale. Un User authentifié ne doit pas pouvoir la lancer. Header secret + timing-safe compare.  
**Écarté** — SessionGuard ; Nest Cron (dep supplémentaire, moins flexible que cron externe).

### MinIO avant Postgres

Supprimer l’objet d’abord évite des octets orphelins payants. Si le delete DB échoue, le prochain run retente (MinIO 404 = ok).  
**Écarté** — hard-delete DB d’abord (risque d’octets fantômes sans métadonnée).

## Pitch oral (entretien)

> Soft-delete 30 jours, puis un job d’ops appelle une route interne avec secret. On ne touche que les Documents déjà en Corbeille assez longtemps : on efface MinIO, puis la ligne. Les Documents actifs ne sont jamais candidats.

## Suite

- PR vers `dev` avec `Closes #5`
- Alerte + À vérifier (#6)
- Cron Compose documenté si besoin
