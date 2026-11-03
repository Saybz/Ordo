# Tranche 058 — En bref avant Notice (prompt Décrire)

> **Métadonnées**  
> **Date** — 2026-10-27  
> **Branche** — `dev`  
> **Issues** — polish hors ticket  
> **Références** — [`docs/design/components.md`](../design/components.md) (En bref), [`028-en-bref-ui.md`](./028-en-bref-ui.md)

## En une phrase

Sur une fiche Document prêt sans Notice, la colonne « En bref » est déjà là : texte rassurant et bouton **Décrire**, même grille que lorsque la Notice est posée.

## Contexte

Sans Notice, la fiche restait en une colonne avec une pill **Décrire** sous la méta. Dès qu’une Notice arrivait, le layout passait en deux colonnes (`max-w-6xl` + bande à droite). L’écart visuel faisait croire à un autre écran. La maquette Figma montrait déjà un panneau droit « à venir » ; la DA écrite disait l’inverse (« Absente sans Notice »).

## Livré

- Composant `DocumentDescribePrompt` : même chrome que `DocumentNoticeBand` (carte, libellé « En bref », pied CTA).
- Texte rassurant : résumé + faits cités par page ; rien n’est modifié avant le clic.
- Fiche : grille xl dès Document `prêt` (avec ou sans Notice) ; prompt mobile au-dessus des pages, sticky à droite dès `xl`.
- Pill **Décrire** retirée de la zone méta.
- `components.md` aligné (prompt sans Notice ; note Corbeille mise à jour).

## Choix techniques

- Réutiliser le layout Notice plutôt qu’un troisième panneau « Actions de l’assistant » (hors MVP).
- Libellé **Décrire** (glossaire / Notice), pas « Analyser ».
- Pendant l’attente : même carte, `aria-busy`, « Description en cours… » — pas de skeleton qui fait disparaître la colonne.

## Comment l’expliquer (oral)

« Tu ouvres un PDF prêt pas encore décrit : à droite, En bref te dit ce qu’Ordo va faire et le bouton Décrire. Après, la Notice remplace le prompt sans changer la place de la colonne. »

## Suite

- Miroir Notion optionnel.
- Option : skeleton fiche déjà en deux colonnes quand on sait que le Document est prêt.
