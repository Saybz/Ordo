# Tranche 008 — Alerte et vue À vérifier

> **Métadonnées**  
> **Date** — 2026-10-09  
> **Branche** — `feat/alertes-a-verifier`  
> **Issues** — [#6](https://github.com/Saybz/Ordo/issues/6)  
> **Références** — [GLOSSARY.md](../../GLOSSARY.md) · suite de [#5](https://github.com/Saybz/Ordo/issues/5) / [#7](https://github.com/Saybz/Ordo/issues/7)

## En une phrase

L’API expose l’entité Alerte (Document + page) et la vue filtrée « À vérifier » : Documents non soft-supprimés qui ont au moins une Alerte ouverte.

## Contexte

Le glossaire fixe À vérifier comme ensemble dérivé des Alertes ouvertes, pas comme Folder. L’OCR/LLM qui créera les alertes n’existe pas encore : création manuelle (seed) pour débloquer l’accueil.

## Livré

- Migration Prisma `Alerte` (`documentId`, `ownerId`, `page`, `message`, `dismissedAt`)
- `POST /alertes`, `GET /alertes` (ouvertes), `POST /alertes/:id/dismiss`
- `GET /documents/a-verifier` (route d’avant `:id`)
- Isolation `SessionGuard` + `ownerId` ; Document actif requis à la création
- Contrats `@ordo/shared-types` ; Insomnia `ordo-alertes.json`

### Volontairement absent

OCR/LLM créateur, invalidation auto au retraitement, UI accueil, ADR dédié (glossaire suffit).

## Choix techniques

### `dismissedAt` nullable

Ouverte = null. Pas d’enum status : un seul cycle dismiss manuel en MVP.

### `ownerId` dénormalisé

Filtre rapide et ownership sans jointure obligatoire à chaque liste ; cohérent avec Document.

### Message factuel

L’API n’interprète pas le texte (pas de détection « illégal ») — règle produit sécurité / glossaire.

## Pitch oral (entretien)

> Une Alerte pointe un Document et une page. Tant qu’elle n’est pas dismiss, le Document apparaît dans À vérifier. Ce n’est pas un dossier Favoris : c’est une vue filtrée pour l’accueil « À votre attention ».

## Suite

- PR vers `dev` avec `Closes #6`
- UI accueil / pastilles plus tard
- Pipeline qui crée des Alertes à l’analyse
