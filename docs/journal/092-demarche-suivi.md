# Tranche 092 — Démarche : suivi et usage

> **Métadonnées**  
> **Date** — 2026-11-11  
> **Branche** — travail local (suite rangement / nav)  
> **Issues** — polish hors ticket (suivi Démarche)  
> **Références** — ADR 005, [`GLOSSARY.md`](../../GLOSSARY.md) (Démarche)

## En une phrase

La Démarche devient visible au quotidien : prochaine action manuelle, section Accueil « À suivre », Ask « ajouter à… », suggestions Notice→Démarche et bandeau « Dans : » sur la fiche Document.

## Contexte

Après création / lien Document↔Démarche, le suivi restait mince : date limite dans la sidebar, pas de prochaine étape, Ask ne créait que des démarches neuves, la fiche Document n’affichait pas les liens.

## Livré

### Haut

- **`Demarche.nextAction`** (texte optionnel, PATCH) : édition sur fiche et liste ; affiché sous le titre et sur l’accueil.
- **Accueil « À suivre »** : jusqu’à 3 démarches `en_cours` overdue / ≤ 7 j (helpers `demarche-due`), avec nextAction et lien fiche.
- **Ask `ajouter_a_demarche`** : parse déterministe, proposition Redis, picker si plusieurs en cours, confirm → `addDocument`.

### Moyen

- **Suggestion Notice→Démarche** : `matchDemarches` (overlap nom / type / résumé), exposée sur `DocumentDetail.demarcheSuggestions`, bandeau « Ajouter à … ? ».
- **Timeline** : docs de la fiche Démarche déjà triés `addedAt` desc ; sous-titre « Ajouté … ».
- **Pastilles** : libellé liste « Retard · N j » ; urgence inchangée (rouge / orange).
- **Bandeau Document** : « Dans : … » (ouvrir / retirer) + suggestions ; picker existant inchangé pour le reste.

## Choix techniques

- Prochaine action **manuelle** : pas de LLM ni de dérivation depuis les Alertes dans cette tranche.
- Suggestion **déterministe** (même esprit que le pré-match rangement) : pas d’appel modèle obligatoire.
- Lien ≠ Folder (ADR 005) : retirer d’une Démarche ne déplace pas le Document.

## Comment l’expliquer (oral)

« Sur l’accueil tu vois les démarches qui approchent, avec ce que tu as noté comme prochaine action. Depuis un papier, Ordo peut proposer d’ajouter à une démarche déjà ouverte, ou tu le demandes à voix haute — et sur la fiche tu vois dans quelles démarches il est déjà. »

## Suite liste `/demarches`

- Groupes **En retard / Bientôt / Plus tard** (helpers `demarche-due`).
- Ligne : `Ensuite · …` si `nextAction` ; docs vides → « Ajouter » (+ `?ajouter=1` sur la fiche) ; survol Docs / Action… / Terminer.
- Sous-titre pédagogique seulement sur l’empty state.

## Suite

- Checklist / notes libres / archivage auto : hors tranche.
