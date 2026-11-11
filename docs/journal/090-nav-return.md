# Tranche 090 — Retour vers le contexte (Document / Comparaison)

> **Métadonnées**  
> **Date** — 2026-11-11  
> **Branche** — travail local  
> **Issues** — polish hors ticket  
> **Références** — —

## En une phrase

Ouvrir un Document ou une Comparaison depuis l’accueil, une Démarche ou une alerte propose un retour vers ce contexte, plus seulement vers Mes documents.

## Contexte

Le fil d’Ariane de la fiche et le lien « ← Document » de la Comparaison pointaient toujours vers la bibliothèque. Depuis une proposition « À comparer » ou une Démarche, on perdait l’endroit d’où l’on venait.

## Livré

- Paramètre `?from=` allowlisté (`nav-return`) : Accueil, Démarche, dossiers, listes, Comparaison…
- Fil d’Ariane Document et en-tête Comparaison lisent `from` (`NavBackLink`).
- Liens enrichis : table Documents, cartes Comparer / Alertes, sources Ask, récents, À ranger (accueil).

## Comment l’expliquer (oral)

« Si tu ouvres un papier depuis une Démarche ou une comparaison proposée, la flèche te ramène là, pas forcément à Mes documents. »

## Suite

- PR avec la tranche rangement si elle part en même temps.
