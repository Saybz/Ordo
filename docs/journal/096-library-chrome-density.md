# Tranche 096 — Bibliothèque : densité chrome mobile

> **Métadonnées**  
> **Date** — 2026-11-11  
> **Issues** — polish hors ticket  
> **Références** — [`095-library-toolbar-ordo.md`](./095-library-toolbar-ordo.md)

## En une phrase

Sur mobile, Mes documents montre d’abord chercher / créer / filtre ; Ordo passe en suggestion sous la barre, avec un seul CTA fort et la grille rangée dans le panneau filtre.

## Contexte

Après 095, phrase + deux chips Ordo + loupe + créer + filtre + grille empilaient trop de chrome avant la grille. Les deux actions Ordo avaient le même poids ; la phrase répétait les boutons.

## Livré

- Ordre : `LibrarySearchToolbar` puis `LibraryOrdoActions`.
- Mobile : pas de phrase ; desktop (`sm+`) : « Ordo peut encore décrire ou ranger. »
- Premier rattrapage = chip ; le second (Ranger) = lien texte.
- Bascule liste/grille mobile : section Affichage dans le panneau Filtres et tri (plus sur la ligne d’outils).

## Choix

- Décrire reste prioritaire quand les deux compteurs sont non nuls (ordre déjà posé côté page).
- Pas de sheet « Ordo · N » : un chip + un lien suffisent sans second geste.
- Le pastille « 1 Insight » vue en capture est le chrome Cursor, pas un toast Ordo (déjà ancré en haut sous `md`).

## Comment l’expliquer (oral)

« Tu cherches et tu crées d’abord. Si Ordo a du travail, une bande légère apparaît en dessous : un bouton principal, l’autre en lien. Grille et filtres vivent dans le même menu. »

## Suite

Vérifier 375 / 768 / 1280 ; éventuellement même panneau Affichage sur la fiche dossier si la ligne d’en-tête grossit.
