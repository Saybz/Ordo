# Tranche 107 — Triage Non lus, toast, nav contextuelle

Date : 2026-11-20

## Résumé

Dock de triage sur la fiche ouverte depuis Non lus ; toast remonté pour ne pas le recouvrir ; entrée Non lus / À vérifier allumée dans la nav quand `?from=` le dit.

## Contexte

Depuis Non lus, supprimer renvoyait mal ; le triage manquait d’actions fixes ; le toast desktop et le dock se chevauchaient ; la sidebar gardait « Mes documents » actif malgré le fil « Non lus ».

## Fait

- Dock portail `document.body` : Supprimer · Déplacer · Suivant (au-dessus onglets mobile / bas desktop)
- File Non lus : après delete / Suivant → prochain non lu (`?from=/non-lus`)
- `useToastPreferTop` tant que le dock est monté
- `isNavItemActive(..., from)` : `?from=/non-lus` ou `/a-verifier` allume cette entrée sur une fiche Document ; fil d’Ariane dossiers inchangé

## Comment l’expliquer (oral)

« Quand tu viens de Non lus, le bas d’écran te propose de supprimer, déplacer ou passer au suivant, et la nav reste sur Non lus. Les toasts passent en haut pour ne pas cacher les boutons. »

## Suite

- Vérifier 375 / 768 / 1280 en capture PR
