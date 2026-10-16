# Tranche 016 — Non lus, Récents, navigation

> **Métadonnées**  
> **Date** — 2026-10-11  
> **Branche** — `feat/document-reading`  
> **Issues** — [#36](https://github.com/Saybz/Ordo/issues/36)  
> **Références** — [GLOSSARY.md](../../GLOSSARY.md) · [`docs/design/responsive.md`](../design/responsive.md)

## En une phrase

Les documents pas encore ouverts se retrouvent dans une vue « Non lus », tous dossiers confondus, et « Voir tout » des récents ouvre la liste complète au lieu de la racine.

## Contexte

Le statut de lecture (`en analyse`, `prêt`, `illisible`) dit si l'API a extrait le texte. Il ne dit pas si l'utilisateur a ouvert la fiche. Une pastille « Prêt » qui disparaît à l'ouverture aurait mélangé les deux. Les fichiers rangés dans des dossiers n'apparaissaient pas non plus dans « Mes documents », donc un filtre de la racine ne pouvait pas servir de file de travail.

## Livré

- `Document.openedAt` : null = Non lu. La migration recopie `createdAt` sur les lignes déjà présentes, pour ne pas marquer toute la bibliothèque « Nouveau ».
- `GET /documents/non-lus` et `POST /documents/:id/ouvert` (à l'ouverture de la fiche).
- Pastille **Nouveau** à côté du statut de lecture. « Prêt » reste sans pastille.
- Page `/non-lus` avec l'emplacement (« Impôts / 2026 » ou « Mes documents »).
- Page `/recents`, même liste que le bloc d'accueil, en entier. « Voir tout » y mène. Pas d'entrée de menu.
- Navigation : onglets mobile Accueil, Documents, Non lus, À vérifier. Favoris et Corbeille dans le tiroir. Barre latérale et rail : Non lus et À vérifier avant Favoris, Corbeille en bas. Compteur sur Non lus et À vérifier.

## Choix techniques

### `openedAt`, pas un quatrième statut de lecture

Le glossaire sépare déjà « Prêt » et « À vérifier ». Non lu est une vue, comme Favoris : le Document garde son emplacement. La Copie ne reprend pas `openedAt` : c'est un nouveau papier.

### Récents hors menu

L'accueil montre déjà les cinq derniers. La page ne fait que prolonger ce bloc. La placer à côté de Non lus et À vérifier aurait mis un journal à côté de deux files à vider.

### Favoris quitte les onglets

La barre du bas a quatre places. Non lus est une file du quotidien, avec un compteur. Favoris est une étagère : un geste de plus, dans le menu, suffit.

## Vérification

- Tests API (110) et navigation web verts.
- Upload : `openedAt` null, présent dans Non lus ; après `POST …/ouvert`, il en sort.
- Navigateur, compte déjà connecté : barre latérale dans l'ordre convenu ; « Voir tout » ouvre `/recents` avec des documents à la racine et dans un dossier ; `/non-lus` vide pour ce compte (fiches déjà ouvertes). Mobile 375 : quatre onglets, Favoris et Corbeille dans le tiroir. Tablette 768 : rail, pas d'onglets.

## Pitch oral (entretien)

> « Prêt » veut dire que le texte a été lu par l'API. « Nouveau » veut dire que la personne n'a pas encore ouvert la fiche. Non lus rassemble ces fiches, peu importe le dossier. Récents est la suite du bloc d'accueil, pas un dossier et pas un onglet.

## Suite

- OCR des PDF scannés
- Embeddings et « Demander à Ordo »
