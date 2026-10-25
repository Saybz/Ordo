# Tranche 056 — Titre proposé après Notice

> **Métadonnées**  
> **Date** — 2026-10-26  
> **Branche** — `dev`  
> **Issues** — polish hors ticket  
> **Références** — [`docs/design/components.md`](../design/components.md) (fiche Document)

## En une phrase

Après la Notice, Ordo propose un titre lisible (`titre | …`) et ne l’applique que si le titre actuel ressemble encore au fichier d’import ; la fiche tronque le titre et montre le nom de fichier en petit dessous.

## Livré

- Prompt Notice : ligne `titre | …` ; parse → `proposedTitle` (hors Notice).
- `shouldAutoRenameTitle` : égal au filename, hash/UUID, token machine.
- `ReadingNoticesService` : update `Document.title` seulement si gate + titre proposé.
- Fiche : `h1` truncaté (plus de chevauchement sur Favoris / Télécharger / Supprimer) ; `originalFilename` discret si différent.

## Comment l’expliquer (oral)

« Tu importes un PDF au nom illisible : après analyse, Ordo le renomme « Facture EDF mars 2025 », et le vrai nom de fichier reste en petit sous le titre. Si tu avais déjà renommé, on ne touche pas. »

## Suite

- Rattrapage masse optionnel pour les prêts déjà décrits avec un titre machine.
- Miroir Notion optionnel.
