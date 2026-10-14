# Tranche 032 — Afficher la Comparaison

> **Métadonnées**  
> **Date** — 2026-10-14  
> **Branche** — `feat/document-comparison`  
> **Issues** — [#64](https://github.com/Saybz/Ordo/issues/64) · carte [#61](https://github.com/Saybz/Ordo/issues/61)  
> **Références** — [031-comparaison-api.md](./031-comparaison-api.md) · [docs/design/components.md](../design/components.md)

## En une phrase

La fiche ouvre une vue qui aligne les écarts cités, et la page citée se lit par-dessus sans quitter la comparaison.

## Contexte

L'API sait comparer deux Documents. Il manquait le geste : choisir le second papier, voir les écarts, et ouvrir la page sans perdre la liste.

## Livré

- **Comparer avec…** n'apparaît que si le Document est prêt et a une Notice. La fenêtre propose les autres Documents prêts déjà décrits, par titre. Le Document courant n'y est pas.
- La vue s'ouvre tout de suite. Le Document de départ est le premier. Dès `lg`, un tableau : libellé, valeur, page. En dessous, une carte par écart, avec le titre sur chaque valeur. Un côté sans citation est un tiret.
- **Aperçu** et **Page N** ouvrent la lecture déjà utilisée sur la fiche, à la page citée. Fermer ramène à la même liste. Rien n'est enregistré : quitter et revenir relance la comparaison.
- « Comparaison en cours… », « Aucun écart cité », « Ordo n'a pas pu comparer ces documents. » avec Relancer.

## Vérification

Contrat et facture déjà décrits. Les écarts d'un seul côté montrent un tiret. Page 3 ouvre la lecture sur cette page ; fermer laisse la liste. À 1280 le tableau tient dans la colonne. À 768 et 375, les cartes se suivent, et un titre long est coupé pour que **Aperçu** reste visible.

## Suite

La comparaison n'est pas encore sur `dev`. La Démarche ([#60](https://github.com/Saybz/Ordo/issues/60)) n'est pas commencée.
