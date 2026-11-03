# Tranche 048 — Bandeaux : actions courantes et déplacements

> **Métadonnées**  
> **Date** — 2026-10-23  
> **Branche** — (travail en cours)  
> **Issues** — suite UX (pas de ticket dédié)  
> **Références** — [`docs/design/components.md`](../design/components.md) (Bandeau)

## En une phrase

Le bandeau confirme les actions qui comptent (import, scan, Boîte, ranger, déplacer) et signale les échecs sans forcer à relire le message d’erreur dans la fenêtre.

## Livré

- Toast succès / échec : import barre du haut, scan → PDF, relevé Boîte.
- Toast après déplacer / copier un Document (`DocumentLocationDialog`) et déplacer un Dossier (ligne + fiche).
- Toast échec : ranger (fiche + fenêtre post-import), écarter un rangement, confirmer une Action proposée (Demander).
- Inventaire `components.md` aligné sur cette liste.

## Comment l’expliquer (oral)

« Tu déplaces un devis dans Impôts / 2026 : un bandeau dit “Déplacé vers Impôts / 2026”. Si le rangement ou la confirmation Demander rate, le même bandeau reprend le message d’erreur. »

## Suite

- Pas de toast sur renommage (volontaire : trop bruyant).
- Journal / Notion miroir optionnel.
