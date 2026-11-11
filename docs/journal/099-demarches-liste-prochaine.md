# Tranche 099 — Démarches : liste resserrée, prochaine action

> **Métadonnées**  
> **Date** — 2026-11-11  
> **Issues** — polish hors ticket  
> **Références** — [#93](https://github.com/Saybz/Ordo/issues/93) (étapes), journal 092–093

## En une phrase

La liste `/demarches` reste une **liste**, mais l’échéance urgente devient une pastille et la **prochaine action** prend le dessus sur le compteur d’étapes ; la fiche affiche le progrès `faites / total`.

## Contexte

Après l’accueil (098), la question était de passer les démarches en cartes. Une liste dense suffit si l’œil voit vite « quoi faire » et « pour quand », sans transformer la page en dashboard.

## Livré

- Grille md resserrée (`max-w-3xl` moins vide).
- Pastilles d’échéance overdue / soon ; texte tertiaire sinon.
- Sous le nom : `Ensuite · …` (ou « Pas d’étape pour l’instant »).
- Fiche : même prochaine action + « N restantes » ; panneau Étapes en `faites / total`.
- Accueil : 6 récents desktop, 3 visibles sous `lg` (CSS).

## Comment l’expliquer (oral)

« Sur la liste, tu vois la prochaine chose à faire, pas un score. Si c’est bientôt ou en retard, la date saute en pastille. Sur la fiche, le compteur d’étapes reste à côté de la file. »
