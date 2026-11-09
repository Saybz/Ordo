# Tranche 083 — Démarches : nav titre + liste resserrée

> **Métadonnées**  
> **Date** — 2026-11-06  
> **Branche** — `polish/demarches-title-link`  
> **Références** — [`docs/design/components.md`](../design/components.md)

## En une phrase

Le titre **Démarches** ouvre la liste ; la page liste gagne densité, échéances lisibles, groupe « En retard », et moins de rouge redondant.

## Contexte

Le lien « Toutes les démarches » finissait hors pouce sur mobile. Sur la page liste, l’échéance était tronquée, la grille trop aérée, et l’urgence se répétait (bord + drapeau + texte + point).

## Livré

- Sidebar : titre cliquable **Toutes ›**, `+` au survol desktop ; lien du bas retiré.
- Filtre En cours / Terminées : `w-fit`, sélection brand light.
- Liste : libellés courts (`Dépassée · 3 j`), plus de point d’urgence, colonnes plus serrées, en-têtes Nom / Docs / Échéance.
- Groupe **En retard** au-dessus des autres en cours ; docs vides en « — ».
- Header resserré ; **Terminer** au survol desktop ; empty states par onglet ; focus visible.

## Comment l’expliquer (oral)

« Tu ouvres toutes les démarches depuis le titre de section. Sur la page, les retards sont regroupés, les dates tiennent en une ligne, et un seul rouge suffit à signaler l’urgence. »
