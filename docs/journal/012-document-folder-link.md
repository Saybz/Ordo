# Tranche 012 — Un Document, un Emplacement

> **Métadonnées**  
> **Date** — 2026-10-10  
> **Branche** — `feat/document-folder-link`  
> **Issues** — [#22](https://github.com/Saybz/Ordo/issues/22) (part of [#20](https://github.com/Saybz/Ordo/issues/20))  
> **Références** — [ADR 004](../adr/004-document-emplacement-unique.md) · Glossaire Emplacement, Copie · #21

## En une phrase

Un Document est rangé à un seul endroit (racine ou un Folder) : on peut le déplacer, le copier vers un autre emplacement, ou l'importer directement dans un dossier.

## Contexte

Le schéma de départ liait Document et Folder en M2M. Une première version de la tranche exposait « attacher / retirer » : le même Document apparaissait à la racine et dans le dossier, perçu comme un doublon. La règle produit a été clarifiée : un seul emplacement, et la Copie est le seul moyen d'avoir le papier dans deux dossiers. Les routes attach / detach n'ont jamais été mergées.

## Livré

- Prisma : `Document.folderId` (nullable, `onDelete: SetNull`), table `DocumentFolder` supprimée. Migration `20261010120000_document_single_location` : reprise du lien le plus ancien de chaque Document.
- `GET /documents?location=root` : seulement les Documents sans Folder. Sans paramètre : tous (Favoris, Accueil).
- `PATCH /documents/:id` : `{ favori?, folderId? }`, `folderId: null` = racine ; vérifie le propriétaire du Document et du Folder cible.
- `POST /documents/:id/copy` `{ folderId }` : CopyObject MinIO côté serveur, nouveau Document (titre et statut de lecture conservés, ni favori ni alertes) ; objet retiré si l'insert Postgres échoue.
- Upload `POST /documents` avec `folderId` : range le Document dans ce Folder uniquement.
- Suppression d'un Folder : tous les Documents du sous-arbre en Corbeille (`findExclusiveDocumentIds` supprimé).
- Web : « Mes documents » ne liste que la racine ; menu ⋮ par ligne (document : Déplacer / Copier ; dossier : Déplacer / Supprimer), sélecteur « Impôts / 2026 » ; bouton Importer dans l'en-tête du dossier ; « Ajouter un document » et « Retirer du dossier » supprimés.
- Glossaire (Folder, Emplacement, Copie), ADR 004, note sur l'ADR 003.

## Choix techniques

### Colonne plutôt que table de liens

Un `folderId` nullable sur Document exprime l'invariant dans le schéma : impossible d'avoir deux emplacements. Une table M2M avec contrainte unique sur `documentId` aurait dit la même chose de façon détournée.

### Copie des octets côté MinIO

`CopyObject` (PUT avec `x-amz-copy-source`, signé SigV4 comme le reste) : les octets ne transitent pas par l'API. Chaque copie a sa propre clé, donc la purge Corbeille de l'une ne casse pas l'autre.

### Filtre racine côté serveur

`?location=root` plutôt qu'un filtre web sur `folderId` : la liste racine reste juste même quand la bibliothèque grandit, et le web n'a pas à charger tous les Documents.

### Menu ⋮ par ligne

`RowMenu` (composant maison, sans dépendance) : une colonne étroite au lieu de boutons qui écrasaient la colonne Nom ; même menu pour les lignes document et dossier. Fermeture au clic extérieur, sur Échap ou après un choix.

## Vérification

- `pnpm check` vert.
- Bout en bout sur Postgres + MinIO locaux : upload racine / dossier, liste racine, déplacement, copie (octets identiques au téléchargement), suppression de dossier → Corbeille, accès d'un autre utilisateur → 404.

## Pitch oral (entretien)

> Au départ, un document pouvait être « lié » à plusieurs dossiers ; à l'usage, ça ressemblait à des doublons. On a remplacé la table de liens par une colonne `folderId` : un document a un seul emplacement, comme dans un explorateur de fichiers. Pour l'avoir ailleurs, on le copie : MinIO duplique l'objet, l'API crée un nouveau document, et chaque copie vit sa vie. Supprimer un dossier devient simple : tout ce qu'il contient part en Corbeille.

## Suite

- PR vers `dev` avec `Closes #22`
- Afficher l'emplacement (fil d'Ariane) sur le détail d'un Document
- Écran Corbeille (#24) : « Supprimer » dans le menu ⋮ des documents, restaurer revient à la racine si le Folder a disparu
