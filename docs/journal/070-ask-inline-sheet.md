# Tranche 070 — Feuille Demander + fermeture au clic document

> **Métadonnées**  
> **Date** — 2026-11-04  
> **Branche** — `fix/ask-inline-sheet`  
> **Références** — polish hors ticket · Demander (#44 / #92)

## En une phrase

Le panneau « Demander à Ordo » devient une feuille basse en mobile, et un clic sur un document trouvé ferme le panneau avant d’ouvrir la fiche.

## Contexte

En production, un clic sur un document dans la réponse naviguait sous le dialog sans le fermer. Le commentaire du code annonçait déjà une feuille basse mobile, mais le rendu était une carte centrée partout — peu lisible au-dessus des onglets.

## Livré

- `AskSources` / vide « rien trouvé » : callback `onLeave` pour fermer le dock avant le `Link`.
- `AskInlineProvider` : filet si le `pathname` change sous le panneau.
- Mobile : feuille ancrée en bas (poignée, coins hauts, safe-area, glisse depuis le bas).
- Desktop (`md+`) : carte centrée inchangée dans l’esprit, même composant.
- Spec `docs/design/components.md` alignée.

## Comment l’expliquer (oral)

« Demander ouvre une feuille depuis le bas sur téléphone. Tu lis la réponse, tu tapes un document : la feuille part, la fiche s’ouvre. Plus de fenêtre coincée par-dessus. »

## Suite

Promo `dev` → `main` + deploy. Optionnel : poignée draggable pour balayer et fermer.
