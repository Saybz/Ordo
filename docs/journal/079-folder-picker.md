# Tranche 079 — Sélecteur de dossier navigable

> **Métadonnées**  
> **Date** — 2026-11-05  
> **Branche** — (locale, hors ticket)  
> **Références** — polish UX Déplacer / Copier / Ranger · DA `components.md` / `responsive.md`

## En une phrase

Le choix d’emplacement n’est plus un `<select>` plat : recherche + parcours par niveaux, lisible et utilisable au doigt.

## Contexte

Avec beaucoup de Folders, la liste déroulante « A / B / C » devenait illisible (surtout mobile) et forçait à créer un dossier via un second sélecteur de parent.

## Livré

- **`FolderPicker`** : champ chercher (sans accents), fil d’Ariane, liste à hauteur fixe (`min(40vh, 16rem)`), slide avant/arrière ~200 ms (WAAPI, entrée seule), **Nouveau dossier ici**, cibles tactiles ~44 px.
- Branché sur **Déplacer / Copier Document**, **Ranger ici** (import / fiche) et **Déplacer Folder** (soi + descendants exclus).
- **`Modal`** : hauteur bornée au viewport, corps défilable ; CTA collés en bas du formulaire.
- Helpers `listChildFolders` / `searchFolders` + tests ; DA à jour.

## Choix

Destination = dossier affiché (modèle Drive) plutôt que « entrer » séparé de « choisir » : un seul geste, le bouton confirme. La Boîte garde encore le select plat (hors périmètre de cette tranche).

## Suite

- Brancher le même picker sur le Folder cible d’une Boîte si le besoin revient.
