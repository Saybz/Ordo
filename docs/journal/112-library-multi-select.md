# Tranche 112 — Mode sélection multiple (bibliothèque)

Date : 2026-11-27  
Issues : [#168](https://github.com/Saybz/Ordo/issues/168)

## Résumé

Sur Mes documents et un Folder, on peut sélectionner plusieurs Documents puis les déplacer, copier, télécharger ou mettre à la Corbeille d’un geste. Le scroll mobile ne démarre plus un drag.

## Contexte

Les actions existaient une par une (⋮). Le drag tactile volait le scroll (`PointerSensor`). Il manquait un mode sélection à la manière des listes mobiles.

## Livré

- Bouton **Sélectionner** / **Annuler** ; appui long sur un Document entre en mode + coche
- Coches liste / grille ; en mode : pas d’ouverture, pas de DnD, pas de ⋮
- Sélection **globale** (Provider layout) : survivre racine ↔ Folders ; snapshots `DocumentSummary` pour le dock hors vue courante ; sortie hors parcours bibliothèque
- En mode : créer dossier, Importer (top bar + fiche Folder), actions Ordo, renommer/déplacer/supprimer le Folder courant — désactivés ou masqués
- Dock : Déplacer, Copier, Télécharger (max 20), Supprimer (Corbeille + Annuler)
- DnD : `MouseSensor` seulement ; `enabled={false}` pendant la sélection
- Boucle client sur les APIs existantes (pas de batch serveur)

## Comment l’expliquer (oral)

« Tu actives Sélectionner, tu coches ce que tu veux, et le bandeau en bas propose déplacer, copier, télécharger ou supprimer — comme un triage, pour plusieurs papiers à la fois. »
