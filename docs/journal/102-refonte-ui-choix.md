# Tranche 102 — Refonte UI : points soulevés, choix retenus

> **Métadonnées**  
> **Date** — 2026-11-11  
> **Issues** — polish hors ticket (suite 094–101)  
> **Références** — `docs/design/responsive.md`, `docs/design/components.md`, `page-measure.ts`

## En une phrase

Cette tranche consolide les **arbitrages produit / UI** (Démarches, parcours d’ajout, Accueil, bibliothèque, grands écrans) : ce qui a été discuté, pourquoi telle solution, et ce qu’on refuse volontairement.

## Bibliothèque & Ranger (094–097)

| Point soulevé                           | Choix                                                                                  | Pourquoi                                                                       |
| --------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Bandeau Ordo trop large / CTA multiples | Ordo **sous** les outils ; un CTA principal + secondaires                              | Hiérarchie : d’abord naviguer/filtrer, puis actions Ordo                       |
| Filtre coupé / z-index                  | Panneau filtre en **portal** `z-70`                                                    | Hors stacking `overflow` de la toolbar                                         |
| Proposer ≠ accepter                     | Deux compteurs (`sansRangement` / `aRanger`) ; bilan avec **Ranger** / **Tout ranger** | Proposer pose une hypothèse ; accepter déplace. Pas de batch API               |
| « N dossiers à accepter »               | Aligné sur **« N documents à ranger »** / pastille **À ranger · N**                    | Le compteur porte sur des Documents, pas des Folders ; même voix que l’accueil |

## Accueil (098)

| Point                       | Choix                                                | Pourquoi                                                                                 |
| --------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Cinq sections au même poids | Héros **À votre attention** ; suite en **pastilles** | Une décision d’abord, le reste est une porte                                             |
| Sticky « Bonjour »          | Non                                                  | Coller le titre fausse la hiérarchie ; sticky utile sur listes longues (Récents colonne) |
| Récents mobile              | 3 visibles / 6 desktop (`max-lg:hidden`)             | Alléger le bas d’écran sans retirer le bloc                                              |

## Démarches — liste (099)

| Point                                 | Choix                                                | Pourquoi                                                                            |
| ------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Cartes vs liste                       | **Liste** dense                                      | Objectifs nommés + échéance + action : une ligne suffit ; les cartes dashboardisent |
| Compteur d’étapes vs prochaine action | **Ensuite · …** sous le nom                          | L’utilisateur veut le geste suivant, pas un score                                   |
| Colonne « Ensuite » à droite          | **Non**                                              | Coupe le couple nom ↔ action ; mobile redeviendrait un sous-texte                   |
| Échéance urgente                      | **Pastille** overdue/soon                            | Un signal local sans point + texte redondants                                       |
| Vide à droite (`max-w-3xl`)           | D’abord élargi, puis **mesure** (voir grands écrans) | Remplir l’écran n’est pas un objectif ; la lisibilité horizontale oui               |

## Démarches — ajouter des documents (100)

| Point                                  | Choix                                                                   | Pourquoi                                                                     |
| -------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Liste plate de tous les titres         | **Parcours** type déplacement (fil, niveaux, slide)                     | La bibliothèque est arborescente ; cocher en navigant est le vrai flux       |
| Coches perdues en changeant de dossier | Sélection en `Set` **persistante**                                      | Sinon impossible de composer une sélection multi-dossiers                    |
| Filtre / tri                           | Icône filtre (Récents, PDF/Image, tri) ; panneau **dans** le `<dialog>` | Portal vers `body` invisible sous `showModal` (top layer)                    |
| « N sélectionnés » au pied             | Retiré ; **cliquable à droite** dans l’en-tête du parcours              | Évite le doublon ; la vue sélection est un filtre, pas un compteur de footer |
| Récents dans le filtre                 | Vue liste plate `createdAt` desc                                        | Même mental model que l’accueil / `/recents`                                 |

## Grands écrans / responsive (101)

| Point                                 | Choix                                                                         | Pourquoi                                                                                     |
| ------------------------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Pleine largeur sur 34″                | **Non** pour listes à peu de colonnes                                         | Distance Nom → Échéance / actions trop longue                                                |
| Centrer l’îlot de contenu             | **Non**                                                                       | Sidebar ancre à gauche ; îlot centré casse l’alignement Ordo                                 |
| Une seule largeur partout             | **Non** — `pageMeasure` : `list` 6xl, `library` 7xl, `read` 3xl, `narrow` 2xl | Lecture ≠ grille docs ≠ liste Démarches                                                      |
| Fiche Démarche « vide » (peu de docs) | Mesure `list` **conservée** malgré l’îlot perçu                               | Cohérence liste/fiche ; densifier le vide interne plus tard si besoin, pas casser le plafond |

## Refus explicites

- Pas de 2ᵉ colonne « prochaine étape » sur `/demarches`.
- Pas de full-bleed des lignes sur ultrawide.
- Pas de sticky Bonjour.
- Pas d’accepter inline sur chaque tuile de la grille Mes documents (densité).

## Comment l’expliquer (oral)

« On a resserré ce qui décide (alerte, prochaine étape, accepter un rangement), et on a plafonné les largeurs pour que l’œil ne traverse pas un écran de 34 pouces. Tout le reste — pastilles, parcours dossiers, wording À ranger — suit la même voix. »
