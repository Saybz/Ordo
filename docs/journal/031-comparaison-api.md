# Tranche 031 — Comparer deux Documents

> **Métadonnées**  
> **Date** — 2026-10-14  
> **Branche** — `feat/document-comparison`  
> **Issues** — [#63](https://github.com/Saybz/Ordo/issues/63) · carte [#61](https://github.com/Saybz/Ordo/issues/61)  
> **Références** — [GLOSSARY.md](../../GLOSSARY.md) (Comparaison, Notice) · [027-notice-lecture.md](./027-notice-lecture.md)

## En une phrase

L'API aligne les écarts entre deux Documents prêts, à partir de leurs Notices et de quelques extraits, sans rien enregistrer.

## Contexte

La Notice décrit un papier. Rien ne mettait encore deux papiers face à face : deux devis, un bail et son avenant. La comparaison ne doit pas relire les fichiers entiers, ni poser d'Alerte.

## Livré

- `POST /documents/:id/comparer` prend le second Document. Les deux doivent appartenir au User, être hors Corbeille, prêts, et avoir une Notice. Sinon 404 ou 409. Un Document ne se compare pas à lui-même.
- Le modèle reçoit les deux Notices, puis au plus quatre extraits courts par Document, cherchés dans le texte déjà lu avec les faits de l'autre Notice. Pas le texte entier, pas de clé de stockage.
- Chaque ligne a un libellé et, pour chaque Document, une valeur et une page, ou un vide. Une page qui n'est ni dans la Notice ni dans un extrait est écartée. « aucune » donne une liste vide. Une prose, ou une réponse sans ligne gardée, ne devient pas « aucun écart » : l'API dit que le modèle n'a pas pu répondre.
- Le Document de départ reste le premier. Les Notices, le statut et les Alertes ne changent pas.

## Vérification

- Tests du parseur, de l'appel au modèle, du refus (pas prêt, sans Notice, autre User, même Document), et de l'absence d'écriture. Pas d'écran : la vue est [#64](https://github.com/Saybz/Ordo/issues/64).

## Suite

- Afficher la Comparaison : bouton, fenêtre, vue, aperçu par-dessus.
