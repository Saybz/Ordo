# Tranche 005 — CRUD Folder et cascade Corbeille

> **Métadonnées**  
> **Date** — 2026-10-09  
> **Branche** — `feat/folders-cascade-corbeille`  
> **Issues** — [#4](https://github.com/Saybz/Ordo/issues/4)  
> **Références** — [ADR 003](../adr/003-folder-cascade-corbeille.md) · [GLOSSARY.md](../../GLOSSARY.md) · suite de [#3](https://github.com/Saybz/Ordo/issues/3)

## En une phrase

L’API expose le CRUD Folder derrière la session Redis ; supprimer un Folder cascade sur le sous-arbre et soft-supprime en Corbeille les Documents qui n’avaient plus de lien hors de ce sous-arbre.

## Contexte

Le schéma Prisma (#2) pose déjà l’arbre Folder, le M2M `DocumentFolder` et `Document.deletedAt`. L’auth (#3) fournit `SessionGuard` et l’isolation par `ownerId`. Sans endpoints Folder, la règle ADR 003 (cascade → Corbeille 30 jours) ne peut pas s’exercer. L’écran Corbeille et le job de purge restent hors MVP UI / hors cette tranche.

## Livré

- `POST /folders`, `GET /folders`, `GET /folders/:id`, `PATCH /folders/:id`, `DELETE /folders/:id`
- Toutes les routes protégées par `SessionGuard` ; 404 si le Folder n’appartient pas au User
- Création / rename / move avec garde anti-cycle (pas de parent dans son propre sous-arbre)
- Détail Folder = enfants Folder **directs** + Documents liés **en direct** (hors soft-deleted)
- Delete en transaction : sous-arbre → soft-delete des Documents exclusifs → suppression Folders feuilles → racine (`onDelete: Restrict` sur le parent)
- Contrats `folderPaths` / `FolderSummary` / `FolderDetail` dans `@ordo/shared-types`
- Tests unitaires service (cascade exclusive vs partagé, ownership, cycle) + contrôleur
- Pas de migration Prisma (schéma déjà suffisant)

### Volontairement absent

Restore Corbeille, purge `deletedAt + 30j` (#5), UI web Folders/Corbeille, attach Document via API (upload #7), Alerte (#6).

## Choix techniques

### Soft-delete exclusif au sous-arbre

Un Document encore lié à un Folder hors sous-arbre reste actif ; seuls ses liens dans le sous-arbre disparaissent avec les Folders. Un Document dont tous les liens étaient dans le sous-arbre reçoit `deletedAt`.  
**Écarté** — hard-delete immédiat ; détacher sans soft-delete (ADR 003).

### Ordre de suppression

`parent` est en `onDelete: Restrict` : on collecte le sous-arbre en BFS, puis on delete en ordre inverse (feuilles d’abord). Les `DocumentFolder` partent via cascade Prisma sur Folder.

### Pas d’API attach Document dans cette tranche

Les fixtures de test construisent les liens via mocks Prisma. L’attach produit arrivera avec l’upload / la bibliothèque Documents.

## Approche

Architecture validée avant code (`ordo-feature`). Tranche backend seule, PR vers `dev`, CI quality / unit / semgrep.

## Problèmes rencontrés

- ESLint `no-unsafe-*` sur `mock.calls` Jest → assertion via `unknown` + `objectContaining`
- `parentId: null` dans les DTOs → `ValidateIf` pour ne pas faire échouer `@IsString` sur null

## Pitch oral (entretien)

> Supprimer un dossier dans Ordo ne veut pas dire détruire les papiers tout de suite. On cascade l’arbre Folder, et seuls les Documents qui n’étaient plus rangés ailleurs partent en Corbeille via `deletedAt`. Ceux encore dans un autre Folder restent. La liste d’un Folder ne montre que les liens directs — pas tout le sous-arbre.

## Suite

- PR vers `dev` avec `Closes #4`
- Job purge Corbeille 30 jours (#5)
- Alertes (#6) et upload MinIO (#7)
