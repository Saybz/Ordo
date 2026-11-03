# Tranche 049 — Demander en panneau inline

> **Métadonnées**  
> **Date** — 2026-10-23  
> **Branche** — (travail en cours)  
> **Issues** — polish UX (pas de ticket dédié)  
> **Références** — [`docs/design/components.md`](../design/components.md) (Demander)

## En une phrase

Depuis une fiche Document (ou toute page hors `/demander`), poser une question ouvre un panneau au-dessus de la page : on ne quitte plus le document.

## Livré

- `AskInlineProvider` + `AskInlineDock` dans le shell : scrim, feuille (mobile) / carte (desktop), champ, résultat.
- Top bar et dock mobile appellent `useAskSubmit` : hors `/demander` → panneau ; sur `/demander` → URL comme avant.
- `AskSessionBody` / `useAskSession` partagés avec la page Demander.
- Suggestions « À préciser » restent dans le panneau (`onPick`).
- Après confirm d’une Action proposée : fermeture du panneau + navigation + toast.

## Comment l’expliquer (oral)

« Tu es sur un devis, tu demandes le préavis : la réponse s’affiche devant le document. Tu fermes, tu es toujours sur la fiche. »

## Suite

- Option : intent « décrire ce document » → bouton Décrire de la fiche sans panneau.
