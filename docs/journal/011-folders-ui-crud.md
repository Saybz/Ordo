# Tranche 011 — UI Folders CRUD

> **Métadonnées**  
> **Date** — 2026-10-10  
> **Branche** — `feat/folders-ui-crud`  
> **Issues** — [#21](https://github.com/Saybz/Ordo/issues/21) (part of [#20](https://github.com/Saybz/Ordo/issues/20))  
> **Références** — API #4 · `docs/design/components.md` · [GLOSSARY.md](../../GLOSSARY.md) Folder / Corbeille

## En une phrase

Le web expose le CRUD Folder déjà présent dans l’API : création à la racine ou en sous-dossier, renommage, déplacement avec garde-fous UI, suppression confirmée par saisie du nom.

## Contexte

L’API Folders (#4) et la navigation lecture (#17) existaient ; le client web ne listait et n’ouvrait que les dossiers. #21 demande les actions utilisateur sans lier encore Document↔Folder (#22).

## Livré

- Client `createFolder` / `updateFolder` / `deleteFolder` (`folderPaths` shared-types)
- Mes documents : bouton « Créer un dossier » → redirection vers le nouveau dossier
- Détail dossier : même tableau bibliothèque (Nom / Statut / Taille / Date) + recherche ; fil d’Ariane selon la profondeur ; créer / renommer / déplacer / supprimer
- `FolderDetail.documents` expose un `DocumentSummary` complet (colonnes alignées)
- Composants modales (`Modal`, `folder-dialogs`) · helpers arbre Folder + tests web

## Choix techniques

### Pas de nouvelle API

Toute la logique métier (anti-cycle, cascade Corbeille) reste dans `FoldersService` ; le web affiche les erreurs HTTP.

### Confirmation suppression explicite

Saisie du nom du dossier pour éviter une suppression accidentelle ; message aligné glossaire (documents exclusifs → Corbeille 30 jours).

## Pitch oral (entretien)

> Le web ne décide pas de la cascade : il appelle DELETE, l’API soft-delete comme prévu en ADR. L’UI explique la conséquence avant que l’utilisateur tape le nom du dossier.

## Suite

- PR vers `dev` avec `Closes #21`
