# Tranche 046 — Accueil, empty, menus, démarche, polish chrome

> **Métadonnées**  
> **Date** — 2026-10-22  
> **Branche** — `feat/scan-pwa-mobile`  
> **Issues** — polish hors ticket · suite de [045](./045-skeletons-chrome.md)  
> **Références** — [`docs/design/components.md`](../design/components.md)

## En une phrase

L’accueil devient un vrai seuil ; les empty mènent à une action ; menus et modales restent visibles et accessibles ; créer une démarche passe par la page liste.

## Livré

### Accueil

- Ligne de situation sous Bonjour ; première alerte en hero (`featured` + CTA « Ouvrir la page ») ; urgentes en tête.
- Attention puis Récents en grille ; À ranger sous Attention (même colonne), liste bordée sans fond blanc.
- Empty Attention « Tout est sous contrôle. » ; Récents avec CTA Mes documents.
- Hover fond subtle sur Récents / À ranger.

### EmptyState

- CTA optionnel (lien ou bouton) : Corbeille, Démarches, À vérifier, Favoris, Non lus, Récents, table Documents.

### Skeletons

- `DocumentDetailSkeleton`, `DocumentSheetSkeleton`, `ComparisonSkeleton` (fiche, aperçu, comparaison).

### Démarches

- **+** sidebar → `/demarches?nouvelle=1` (ouvre le dialogue sur la liste).
- Bouton **Nouvelle démarche** sur `/demarches` (pleine largeur en mobile).

### Menus / modales

- `RowMenu` en portail : position selon l’espace (Importer près de la sidebar) ; focus premier item ; retour focus déclencheur.
- `Modal` : dialog plein viewport + panneau centré ; focus titre ; restauration focus à la fermeture.

### Shell et marque

- Identité compte en bas de sidebar (discret, non cliquable) ; air avant Corbeille.
- OrdoMark sur Décrire / Proposer un dossier / en-tête Réponse Demander.
- Champ Demander sans ombre.

## Suite

- Captures `docs/design/screens/` à rafraîchir.
- Miniatures Récents / widgets : hors scope.
