# Tranche 010 — Favori (PATCH Document)

> **Métadonnées**  
> **Date** — 2026-10-10  
> **Branche** — `feat/favori-toggle`  
> **Issues** — [#23](https://github.com/Saybz/Ordo/issues/23) (part of [#20](https://github.com/Saybz/Ordo/issues/20))  
> **Références** — [GLOSSARY.md](../../GLOSSARY.md) · maquette `docs/design/screens/document-detail.png`

## En une phrase

L’utilisateur peut marquer ou retirer un Document en favori depuis le détail ; l’API persiste le booléen après contrôle propriétaire, la vue Favoris reflète le filtre existant.

## Contexte

Le champ `favori` existait en base et s’affichait en lecture seule (#17). La page `/favoris` filtrait déjà `GET /documents` côté web. Il manquait l’endpoint et l’action UI « Ajouter aux favoris ».

## Livré

- `UpdateDocumentRequest` dans `@ordo/shared-types`
- `PATCH /documents/:id` avec `{ favori: boolean }`, `SessionGuard` + `requireOwnedActive` (document actif, même règle que GET)
- Bouton détail document (sans mise à jour optimiste : l’étoile suit la réponse API)
- Tests unitaires service + contrôleur documents

## Choix techniques

### PATCH plutôt qu’une route action

Aligné sur `PATCH /folders/:id` : le Favori est une marque sur le Document, pas une entité séparée. La route pourra accueillir d’autres champs éditables plus tard.

### Pas d’optimiste

Toggle simple ; en cas d’échec réseau ou session, l’UI reste alignée avec Postgres sans rollback.

## Pitch oral (entretien)

> Favori n’est pas un Folder : c’est un flag sur le document. Le web appelle PATCH, l’API vérifie le propriétaire comme pour le téléchargement, puis met à jour une colonne. Favoris reste une vue filtrée de la bibliothèque.

## Suite

- PR vers `dev` avec `Closes #23`
