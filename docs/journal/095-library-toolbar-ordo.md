# Tranche 095 — Bibliothèque : outils compact + bandeau Ordo

> **Métadonnées**  
> **Date** — 2026-11-11  
> **Issues** — polish hors ticket  
> **Références** — [`094-library-grid-longpress-menu.md`](./094-library-grid-longpress-menu.md), tokens `--ai-*`

## En une phrase

Sur mobile, la bibliothèque tient en une ligne d’outils ; les rattrapages IA (Décrire, Proposer) vivent dans un bandeau Ordo distinct, seulement s’il y a du travail.

## Contexte

Deux gros boutons texte + recherche + filtre + grille mangeaient la moitié du viewport. Les actions Ordo se confondaient avec « Créer un dossier ».

## Livré

- Ligne outils : mobile = loupe + créer + filtre + grille ; la loupe s’étend et masque le reste (`LibrarySearchToolbar`).
- `LibraryOrdoActions` : pastille tokens IA, chips « Décrire · N » / « Ranger · N ».
- Dossier : même recherche repliable + créer en icône.

## Choix

- Ordo ≠ chrome bibliothèque : fond `--ai-subtle`, marque OrdoMark.
- Pas d’icône seule pour Décrire / Ranger : libellé court + compteur.

## Comment l’expliquer (oral)

« Chercher et créer restent en haut. Quand Ordo a quelque chose à proposer, une bande violette légère apparaît — ce n’est pas un bouton de plus dans la barre. »
