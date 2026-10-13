# Tranche 028 — En bref sur la fiche

> **Métadonnées**  
> **Date** — 2026-10-13  
> **Branche** — `feat/document-notice`  
> **Issues** — [#58](https://github.com/Saybz/Ordo/issues/58) · carte [#56](https://github.com/Saybz/Ordo/issues/56)  
> **Références** — [GLOSSARY.md](../../GLOSSARY.md) (Notice) · [027-notice-lecture.md](./027-notice-lecture.md)

## En une phrase

La fiche montre la Notice « En bref » à droite du papier : deux phrases, puis les faits cités. L'utilisateur peut décrire un Document ou rattraper ceux qui n'en ont pas.

## Contexte

L'API pose déjà la Notice à la lecture et expose décrire / rattraper. Rien ne s'affichait.

## Livré

- **En bref** à droite du papier dès un écran large : un résumé en deux phrases, le type en libellé, puis les faits (valeur et page cliquables). La colonne reste visible en défilant. En dessous de cette largeur, la carte passe au-dessus des pages.
- Bouton **Décrire** sur la fiche si le Document est prêt et sans Notice. Pendant le travail : « Description en cours… », puis la bande apparaît.
- Sur Mes documents, à côté de Créer un dossier : **Décrire N documents** seulement s'il reste des prêts sans Notice.

## Suite

- Ignorer un fait faux (#59).
