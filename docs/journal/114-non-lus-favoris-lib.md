# Tranche 114 — Non lus / Favoris : filtre, grille, sélection

Date : 2026-11-27  
Issues : suite [#168](https://github.com/Saybz/Ordo/issues/168)

## Résumé

Non lus et Favoris reprennent la barre de Mes documents : filtre (PDF / Image / À ranger), tri, bascule liste/grille, mode sélection avec dock, actions ⋮. La sélection survit aussi sur ces routes.

## Contexte

Ces pages n’avaient qu’une recherche locale. Impossible de basculer en grille, de filtrer par type ou de cocher plusieurs documents pour une action groupée — alors que le Provider de sélection existait déjà pour Mes documents / Folders.

## Livré

- `isLibraryPath` étendu à `/non-lus` et `/favoris` (pas de reset de sélection)
- Même shell UI : `LibrarySearchToolbar`, `LibraryViewControls`, `LibraryLayoutToggle`, `LibrarySelectionToggle`
- Pipeline local : recherche → `filterLibraryDocuments` → `sortLibraryDocuments`
- `DocumentsTable` avec `layout`, `selection`, `DocumentRowActions` ; Favoris charge aussi les Folders pour le lieu et le ⋮
- Pas de DnD ni « Créer un dossier » (listes transverses)

## Comment l’expliquer (oral)

« Sur Non lus ou Favoris, tu as les mêmes contrôles que dans Mes documents : tu filtres, tu passes en grille, tu sélectionnes, et le bandeau du bas fait le reste. »

## Suite

- Même traitement possible pour Récents
