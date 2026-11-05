# Tranche 078 — Fiche Document : chrome mobile allégé

> **Métadonnées**  
> **Date** — 2026-11-05  
> **Branche** — (locale, hors ticket)  
> **Références** — polish fiche · suite rangement / En bref

## En une phrase

Sur téléphone, la fiche laisse voir le document plus tôt : En bref se replie, le rangement et les actions métier tiennent moins de place.

## Contexte

Avec une proposition de dossier et une Notice, le viewport mobile était rempli de chrome (bandeau rangement, carte En bref, deux CTA pleine largeur) avant le papier.

## Livré

- **En bref** sous `xl` : fermé par défaut (`collapsible`), type + résumé tronqué, chevron ; faits et Décrire à nouveau à l’ouverture. Colonne `xl` inchangée (toujours ouverte).
- **Rangement** : une ligne de question + **Ranger**, secondaires en liens texte.
- **⋮** : variante `list` (triage) vs `detail` (atelier + démarche / comparer / favori / télécharger).
- Bandeau rangement en `w-fit` (plus de vide desktop entre texte et **Ranger**).
- Crayon collé au titre dès `md` ; chips métier desktop.
- `docs/design/components.md` aligné.

## Choix

En bref reste **au-dessus** des pages (même replié) pour garder « Page N » et les faits à portée, sans scroller tout le PDF. Accessibilité : `aria-expanded` / `aria-controls` sur le bouton d’ouverture.

## Suite

- Mémoriser l’ouverture En bref si le besoin revient.
