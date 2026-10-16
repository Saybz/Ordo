# Tranche 033 — Démarche : entité et API

> **Métadonnées**  
> **Date** — 2026-10-16  
> **Branche** — `feat/demarche`  
> **Issues** — [#66](https://github.com/Saybz/Ordo/issues/66) · carte [#60](https://github.com/Saybz/Ordo/issues/60)  
> **Références** — [GLOSSARY.md](../../GLOSSARY.md) (Démarche) · [ADR 005](../adr/005-demarche-lie-ne-range-pas.md) · [ADR 004](../adr/004-document-emplacement-unique.md)

## En une phrase

L'API crée, lie et termine des Démarches sans déplacer ni supprimer de Documents.

## Contexte

Une Démarche est un objectif nommé (« Déclarer les impôts 2026 »), pas un Folder. Le Document garde son Emplacement unique ; le lien est plusieurs-à-plusieurs. Cette tranche pose l'entité et les endpoints. Pas d'écran.

## Livré

- Modèle Prisma `Demarche` (nom, date limite jour, état `en_cours` / `terminee`) et table de lien `DemarcheDocument` (`addedAt`). Cascade des deux côtés du lien : supprimer la Démarche retire les liens seulement ; détruire un Document (purge) retire le lien.
- CRUD : créer, lister, détail, renommer, poser / effacer la date, terminer / rouvrir (`PATCH` avec `state`), supprimer. Ajouter ou retirer un Document. Ajouter deux fois ne crée pas de doublon et ne change pas `addedAt`.
- Liste triée : en cours d'abord, date la plus proche, puis sans date par nom ; terminées ensuite. Détail : Documents hors Corbeille (ordre d'ajout) et Alertes ouvertes de ces Documents (même tri que l'accueil).
- Chaque lecture et écriture vérifie le propriétaire. Document d'un autre User ou en Corbeille : 404. Une Copie ne reprend pas les Démarches.
- Contrats dans `packages/shared-types`, glossaire, ADR 005, `CLAUDE.md` (Comparaison livrée, Démarche API en cours).

## Vérification

- Tests service / contrôleur : tri, doublon, 404 propriétaire / Corbeille, effacement de date, terminer / rouvrir, suppression sans toucher aux Documents, filtre Corbeille du détail. Migration appliquée en local.

## Suite

- Navigation et page Démarche : [#67](https://github.com/Saybz/Ordo/issues/67).
- Ajouter des Documents depuis la fiche et depuis la page : [#68](https://github.com/Saybz/Ordo/issues/68).
