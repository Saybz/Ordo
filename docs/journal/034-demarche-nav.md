# Tranche 034 — Démarche : navigation et page

> **Métadonnées**  
> **Date** — 2026-10-16  
> **Branche** — `feat/demarche`  
> **Issues** — [#67](https://github.com/Saybz/Ordo/issues/67) · carte [#60](https://github.com/Saybz/Ordo/issues/60) · API [#66](https://github.com/Saybz/Ordo/issues/66)  
> **Références** — [ADR 005](../adr/005-demarche-lie-ne-range-pas.md) · [033-demarche-api.md](./033-demarche-api.md) · [components.md](../design/components.md)

## En une phrase

On voit les Démarches en cours dans le menu, et on ouvre leur page pour terminer, renommer ou retirer un Document.

## Contexte

L’API de la Démarche était livrée (#66). Il manquait la navigation et l’écran : sans eux, l’objectif nommé reste invisible.

## Livré

- Section **Démarches** dans la barre latérale (ordinateur) et le tiroir (mobile) : en cours seulement, date la plus proche d’abord, point rouge si dépassée, orange à ≤ 7 jours. Lien « Toutes les démarches ». Pas de compteur. Onglets mobiles inchangés.
- Rail tablette : icône Flag vers `/demarches`, avec le point agrégé.
- `/demarches` : en cours puis terminées. Page Démarche : date relative, Alertes en cartes Finding, Documents avec Emplacement, **Terminer** / **Rouvrir**, renommer, date limite, supprimer (confirmation : aucun Document n’est touché), **Retirer de la démarche** sans confirmation.
- Création et ajout de Documents : hors scope (#68).
- Vérifié à 375, 768 et 1280. `docs/design/components.md` à jour.

## Suite

- Ajouter des Documents depuis la fiche et depuis la page : [#68](https://github.com/Saybz/Ordo/issues/68).
