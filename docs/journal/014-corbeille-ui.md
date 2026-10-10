# Tranche 014 — Supprimer, Corbeille, restaurer

> **Métadonnées**  
> **Date** — 2026-10-10  
> **Branche** — `feat/corbeille-ui`  
> **Issues** — [#24](https://github.com/Saybz/Ordo/issues/24) (part of [#20](https://github.com/Saybz/Ordo/issues/20))  
> **Références** — [ADR 003](../adr/003-folder-cascade-corbeille.md) · Glossaire Corbeille · #4 · #5 · [`docs/design/responsive.md`](../design/responsive.md)

## En une phrase

Un Document se supprime depuis la liste ou son détail, part en Corbeille pendant 30 jours, et se restaure à son emplacement d'origine — avec un « Annuler » immédiat.

## Contexte

La règle existait côté API : `Document.deletedAt`, suppression d'un Folder qui envoie son sous-arbre en Corbeille, purge à 30 jours protégée par un secret d'ops. Il manquait la suppression directe d'un Document, l'écran Corbeille et la restauration. Pour une bibliothèque de papiers administratifs, une suppression doit pouvoir être défaite sans passer par un support.

## Livré

- **API**
  - `DELETE /documents/:id` → 204 : `deletedAt` posé après contrôle du propriétaire. Favori, Alertes et Emplacement sont conservés.
  - `GET /corbeille` : Documents supprimés de l'utilisateur, du plus récent au plus ancien, avec le nom du Folder d'origine et la date de destruction (`purgeAt`).
  - `POST /corbeille/:id/restore` : remet `deletedAt` à null. 404 si le Document n'est pas à l'utilisateur, pas en Corbeille, ou déjà purgé.
  - Type partagé `CorbeilleItem` ; conversion `toDocumentSummary` extraite et partagée entre Documents et Corbeille (jamais de `storageKey`).
- **Web**
  - Menu ⋮ d'un Document : « Supprimer » (confirmation). Bouton « Supprimer » sur le détail, qui renvoie vers le dossier ou « Mes documents ».
  - Bandeau « « Bail » mis en Corbeille · Annuler » pendant 6 secondes ; il survit à la navigation depuis le détail.
  - Page `/corbeille` : origine, délai avant destruction, « Restaurer », puis bandeau « Ouvrir ».
  - Accès : bas de la barre latérale et du rail ; sur mobile, tiroir ouvert par ☰ (barre latérale complète, Corbeille en bas). L'avatar ne garde que les actions du compte.
  - Le badge À vérifier se recalcule après suppression, restauration ou import.
  - Confirmation de suppression d'un dossier : précise que les dossiers, eux, ne se restaurent pas.

## Choix techniques

### Restauration en une requête

`updateMany` filtré sur `id`, `ownerId` et `deletedAt not null`, puis lecture : la vérification du propriétaire et le changement d'état sont atomiques. Une restauration concurrente d'une purge renvoie 404 au lieu d'une erreur serveur.

### Retour à l'emplacement d'origine

Rien n'est stocké en plus : `folderId` reste posé pendant le séjour en Corbeille. Si le Folder est supprimé entre-temps, la clé étrangère `ON DELETE SET NULL` remet le Document à la racine. La page Corbeille l'annonce (« Dans Mes documents »).

### `purgeAt` calculé par l'API

La durée de rétention est une configuration serveur (`CORBEILLE_RETENTION_DAYS`). L'API renvoie la date ; le web n'affiche qu'un délai (« dans 12 jours »), testé à part.

### Bandeau au niveau du layout

Le `ToastProvider` est monté dans le layout racine, au-dessus des pages. Une suppression depuis le détail navigue vers le dossier sans perdre l'« Annuler » ; l'annulation ramène sur le détail.

### Tiroir mobile plutôt que menu de l'avatar

Une première version plaçait la Corbeille dans le menu de l'avatar. Elle mélangeait compte et navigation, et ne tenait pas les Démarches à venir (une liste qui grandit). Les onglets gardent les quatre écrans quotidiens ; un tiroir ☰ affiche la barre latérale complète. C'est le même composant `SidebarNav` qu'en tablette et ordinateur : une entrée ajoutée une fois apparaît partout. `<dialog>` natif pour Échap, focus piégé et fond inerte, sans dépendance.

### Confirmation **et** Annuler

La confirmation évite le geste accidentel ; l'Annuler couvre la mauvaise cible. Les deux restent légers : un clic chacun.

## Problèmes rencontrés

- **Badge figé** : le rechargement du badge ne se relançait qu'au premier import (dépendance d'effet inchangée). Remplacé par un appel direct depuis l'événement (suppression, restauration, import), exposé via `useRefreshShellBadge`.
- **Serveur API sans les nouvelles routes** : le mode watch avait échoué pendant que `shared-types` n'était pas reconstruit, puis ne relançait plus. Redémarrage du serveur de dev.
- **Ligne Corbeille tronquée en mobile** : le délai avant destruction était coupé. Origine et délai passent sur deux lignes sous 768 px.

## Vérification

- `pnpm check` vert (API 93 tests, web 13, shared-types 7).
- API via `curl` : un autre utilisateur reçoit 404 (suppression, restauration) ; Document supprimé absent des listes, du détail et du téléchargement ; restauration dans son Folder ; double restauration 404.
- Navigateur : supprimer depuis la liste → Annuler ; supprimer depuis le détail → retour au dossier → Corbeille → Restaurer → Ouvrir. 375 / 768 / 1280 px sans défilement horizontal. Captures : `docs/design/screens/corbeille/`.

## Pitch oral (entretien)

> Supprimer ne détruit rien : le document part en Corbeille 30 jours, avec un « Annuler » tout de suite et un « Restaurer » ensuite. L'API vérifie le propriétaire à chaque étape, et la restauration est une seule requête filtrée, donc pas de course avec la purge. Le document revient à son dossier, ou à la racine si le dossier n'existe plus — c'est la base de données qui le garantit.

## Suite

- Docs `CLAUDE.md` et périmètre MVP (#25)
- Suppression depuis Favoris / À vérifier (même menu) si le besoin apparaît
