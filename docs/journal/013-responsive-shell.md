# Tranche 013 — Responsive mobile et tablette

> **Métadonnées**  
> **Date** — 2026-10-10  
> **Branche** — `feat/responsive-shell`  
> **Issues** — [#29](https://github.com/Saybz/Ordo/issues/29) (part of [#20](https://github.com/Saybz/Ordo/issues/20))  
> **Références** — [`docs/design/responsive.md`](../design/responsive.md) · skill `ordo-ui` · règle `20-frontend`

## En une phrase

Ordo s’utilise sur mobile et tablette : navigation adaptée, bibliothèque en cartes, et une convention écrite pour que chaque écran suivant soit livré responsive.

## Contexte

Les maquettes ne couvrent que l’ordinateur. Le cadre de l’app (barre latérale fixe de 240 px, marges de 40 px) écrasait la colonne Nom du tableau sous ~1000 px de large. Plutôt que d’attendre des maquettes mobiles, la tranche pose une convention à partir des tokens et composants existants, et l’applique au cadre et à la bibliothèque.

## Livré

- **Navigation** : barre latérale complète (ordinateur), rail d’icônes (tablette), onglets en bas `BottomNav` (mobile). Une seule liste d’entrées (`nav-items.ts`) ; « Mes documents » reste actif dans un dossier ou un détail (`lib/nav-active.ts`, testé).
- **Barre du haut** : en mobile, logo + Importer en icône + avatar (bouton de déconnexion) ; « Demander à Ordo » masqué.
- **Bibliothèque** : tablette sans colonne Taille ; mobile en cartes (titre, « statut · date », ⋮), sans en-têtes.
- **En-tête dossier mobile** : Renommer / Déplacer / Supprimer dans un menu ⋮.
- **Marges et titres** réduits en mobile ; menu ⋮ à 40 px tactiles en mobile.
- **Convention** : `docs/design/responsive.md`, rappel dans le skill `ordo-ui` et la règle `20-frontend` ; captures de référence dans `docs/design/screens/responsive/`.

## Choix techniques

### Seuils Tailwind par défaut

`md` (768) et `lg` (1024), sans configuration : le style mobile s’écrit d’abord, les surcharges suivent. Aucun JavaScript de détection d’écran, donc pas de saut d’affichage au chargement.

### Onglets en bas plutôt que tiroir

Quatre entrées tiennent dans une barre d’onglets, toujours visibles et atteignables au pouce ; un tiroir cache la navigation derrière un geste de plus.

### Pas de skill ni de dépendance externe

Le skill `ordo-ui` et la DA locale suffisent ; la convention vit dans le dépôt, là où l’agent la relit à chaque ticket.

## Vérification

- `pnpm check` vert.
- Navigateur à 375 / 768 / 1280 px : Accueil, Mes documents, dossier, détail, fenêtre de déplacement ; aucun défilement horizontal.

## Pitch oral (entretien)

> Sans maquette mobile, on a écrit une convention courte : trois largeurs, mobile d’abord, et une règle « terminé = vérifié à 375, 768 et 1280 ». La navigation devient un rail sur tablette et des onglets sur mobile ; le tableau devient des cartes. Comme la règle est dans le dépôt, chaque nouvel écran la suit sans y repenser.

## Suite

- Corbeille (#24) livrée directement responsive
- Aperçu document : à revoir en mobile quand le viewer arrivera
