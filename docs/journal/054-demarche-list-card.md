# Tranche 054 — Liste Démarches : compteur, catégories, actions

> **Métadonnées**  
> **Date** — 2026-10-25  
> **Branche** — `feat/polish-ux-octobre`  
> **Issues** — polish UX hors ticket (suite #67)  
> **Références** — [`docs/design/components.md`](../design/components.md) (Démarches)

## En une phrase

`/demarches` passe d’une ligne quasi vide à une liste groupée avec compteur de documents, bascule En cours / Terminées, colonnes légères dès `md`, et menu ⋮.

## Livré

- API : `DemarcheSummary.documentCount` (Documents liés hors Corbeille).
- Bascule **En cours / Terminées** (`DemarcheCategoryTabs`) avec compteurs ; badge rouge s’il y a des échéances dépassées.
- Liste unique groupée (`max-w-3xl`) : grille fixe nom | docs | échéance dès `md` ; mobile empilé.
- Ligne : drapeau, bord gauche teinté si urgence, point réservé (alignement), ⋮ (Terminer / Rouvrir, Renommer, Date limite…, Supprimer).
- Ajout de documents depuis la fiche : sélection multi + validation (plus d’ajout au simple clic).
- Skeletons et inventaire composants alignés.

## Comment l’expliquer (oral)

« Tu filtres En cours ou Terminées, tu vois combien de docs et si ça presse, tu agis au ⋮ sans ouvrir la fiche. Pour ajouter des docs, tu coches puis tu confirmes. »

## Suite

- Compteur de pages PDF si le besoin produit le justifie.
- Miroir Notion optionnel.
