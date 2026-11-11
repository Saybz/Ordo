# Tranche 091 — Fil d’Ariane : retour et emplacement

> **Métadonnées**  
> **Date** — 2026-11-11  
> **Branche** — polish/rangement-nav-return (suite)  
> **Issues** — polish hors ticket  
> **Références** — [`090-nav-return.md`](./090-nav-return.md)

## En une phrase

Sur la fiche Document, une seule ligne d’Ariane combine le retour contextuel et le chemin bibliothèque, sans les confondre.

## Contexte

Le `?from=` remplaçait « Documents » dans le fil : depuis une Démarche, on perdait un accès clair à l’emplacement (surtout à la racine). Deux lignes auraient alourdi l’en-tête.

## Livré

- Préfixe `← Démarche ·` (Accueil, etc.) seulement si `from` est hors bibliothèque.
- Ensuite toujours `Documents / …` cliquable vers Mes documents et les Folders.
- Helper `isLibraryReturnPath` ; composant `DocumentBreadcrumb`.

## Comment l’expliquer (oral)

« Tu reviens d’où tu viens, et tu peux aussi ouvrir le dossier où le papier est rangé — sur la même ligne. »
