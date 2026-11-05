# Tranche 076 — Recadrage Scanner : pré-cadre, loupe, rotation

> **Métadonnées**  
> **Date** — 2026-11-05  
> **Branche** — (locale, hors ticket)  
> **Références** — suite 075 · polish hors ticket · [#85](https://github.com/Saybz/Ordo/issues/85) (suite)

## En une phrase

Le cadre de départ n’occupe plus toute la photo, une loupe aide à viser les coins au doigt, et on peut redresser la page d’un quart de tour avant de valider.

## Contexte

Après la marge autour de l’aperçu (poignées saisissables), le recadrage restait un plein cadre sans aide visuelle. Les photos téléphone sont souvent de travers ; le doigt cache le coin qu’on ajuste.

## Livré

- `suggestedCrop` (inset 6 %) comme cadre initial ; « Tout garder » remet le plein cadre.
- Grille des tiers pendant le drag.
- Loupe fixe (~2,4×) sur coin / bord pendant le drag.
- Rotation horaire 90° (`rotateImage90Cw`) : pixels sur canvas, aperçu + crop réinitialisés ; la session encode la source (éventuellement tournée).
- Tests unitaires sur `suggestedCrop`.

## Choix

Pas de détection de bords ni de perspective (toujours hors scope #85). La rotation bake les pixels plutôt qu’un CSS transform, pour que le crop reste en fractions cohérentes à l’encode. La loupe lit l’aperçu déjà à l’écran (pas un second decode pleine résolution).

## Suite

- Verrouillage de ratio (A4) si le besoin revient.
- Détection de coins / perspective quand le rectangle manuel freine vraiment l’usage.
