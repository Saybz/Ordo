# Tranche 006 — Upload Document vers MinIO

> **Métadonnées**  
> **Date** — 2026-10-09  
> **Branche** — `feat/upload-minio`  
> **Issues** — [#7](https://github.com/Saybz/Ordo/issues/7)  
> **Références** — [GLOSSARY.md](../../GLOSSARY.md) · sécurité (pas de clé MinIO dans le web) · suite de [#4](https://github.com/Saybz/Ordo/issues/4)

## En une phrase

L’API accepte un upload authentifié, stocke les octets dans MinIO, enregistre les métadonnées Document en Postgres, et délivre un téléchargement via URL présignée courte — sans exposer credentials ni `storageKey` au client.

## Contexte

Après auth et Folders, la bibliothèque n’avait toujours pas d’octets. ADR / règles : le web ne parle jamais à MinIO. L’issue #7 pose le pont API → bucket. Le job purge (#5) pourra ensuite détruire les objets via `storageKey`.

## Livré

- Migration Prisma : `storageKey`, `mimeType`, `sizeBytes`, `originalFilename` sur `Document`
- `StorageModule` + client S3 path-style minimal (Put / Delete / ensure bucket / présign GET)
- `POST /documents` (multipart), `GET /documents`, `GET /documents/:id`, `GET /documents/:id/download`
- `SessionGuard` + isolation `ownerId` ; réponses sans `storageKey`
- Best-effort `deleteObject` si l’insert Postgres échoue après Put
- `readingStatus` reste `en_analyse` (pipeline OCR/IA plus tard)
- Contrats `@ordo/shared-types` ; variables MinIO dans `.env.example` ; Insomnia mis à jour
- Tests unitaires Documents / Storage config / présign (client S3 mocké côté service)

### Volontairement absent

SDK `@aws-sdk/*` (bloqué par `trustPolicy` pnpm sur cette machine — client natif `fetch` + SigV4 à la place), OCR/IA, UI web, soft-delete Document dédié, attach Folder à l’upload, purge (#5), Alerte (#6).

## Choix techniques

### Client S3 maison plutôt que SDK AWS

MinIO parle le protocole S3. Le SDK AWS est le choix habituel, mais `pnpm` `trustPolicy=no-downgrade` refusait l’install (conflit `chokidar`). Un client minimal couvre Put / Delete / présign pour le MVP, sans nouvelle dépendance.  
**Écarté** — forcer l’install en désactivant la trust policy ; streamer le fichier via l’API (plus lourd, moins aligné « URL signée courte »).

### URL présignée 60 s

`GET .../download` vérifie le propriétaire, puis renvoie `{ url, expiresAt }`. Le navigateur (ou Insomnia) GET MinIO directement ; la clé racine ne quitte pas le serveur. Ne pas logger l’URL.

### Clé objet

`users/{ownerId}/documents/{documentId}` — isolée par user, stable pour la purge #5.

## Approche

Architecture validée avant code (`ordo-feature`). Branche → PR `dev`, `Closes #7`.

## Problèmes rencontrés

- Install `@aws-sdk/client-s3` bloquée (maturity turbo optionnels + trust `chokidar`) → client natif
- `.npmrc` `minimum-release-age-exclude` pour binaires plateforme turbo/next (utile pour futurs `pnpm add`)

## Pitch oral (entretien)

> L’utilisateur envoie un PDF à l’API, jamais à MinIO. On vérifie la session, on Pose l’objet sous une clé owner/document, on crée la ligne Postgres. Pour lire, l’API signe une URL d’une minute. Le front ne voit ni clé ni `storageKey`. Si Postgres échoue après le Put, on tente de supprimer l’objet — best-effort anti-orphelin.

## Suite

- PR vers `dev` avec `Closes #7`
- Job purge Corbeille 30 jours (#5)
- Alerte + À vérifier (#6)
