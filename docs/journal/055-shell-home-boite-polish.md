# Tranche 055 — Shell, accueil et Boîte : polish UX

> **Métadonnées**  
> **Date** — 2026-10-25  
> **Branche** — `feat/polish-ux-octobre`  
> **Issues** — polish hors ticket  
> **Références** — [`docs/design/components.md`](../design/components.md) · ADR 006

## En une phrase

La sidebar garde Corbeille visible quand il y a trop de Démarches, l’accueil aligne les survols des listes, et les erreurs Boîte ne s’affichent plus en double.

## Livré

- **Sidebar** : seule la liste des Démarches scroll ; liens du haut, « Toutes les démarches », compte et Corbeille restent fixes.
- **Accueil** : listes « À ranger » et « Récemment ajoutés » en conteneur `overflow-hidden` + `rounded-2xl` pour un survol bord à bord.
- **Boîte** : message session Gmail adouci (API + mapping web) ; échec de relevé → toast seul (plus d’erreur inline en double).

## Comment l’expliquer (oral)

« Beaucoup de démarches : tu scrolles juste la liste du milieu, Corbeille reste en bas. Sur l’accueil le gris au survol épouse le cadre. Si Gmail a expiré, un seul bandeau le dit clairement. »

## Suite

- Persistance du layout bibliothèque sur le compte (proposé, non livré).
- Miroir Notion optionnel.
