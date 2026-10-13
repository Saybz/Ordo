# Tranche 027 — Une Notice à la lecture

> **Métadonnées**  
> **Date** — 2026-10-13  
> **Branche** — `feat/document-notice`  
> **Issues** — [#57](https://github.com/Saybz/Ordo/issues/57) · carte [#56](https://github.com/Saybz/Ordo/issues/56)  
> **Références** — [GLOSSARY.md](../../GLOSSARY.md) (Notice, Alerte) · [024-alertes-lecture.md](./024-alertes-lecture.md)

## En une phrase

Une fois le Document prêt, l'API en garde une description courte : le type, quelques faits cités par une page, un résumé seulement s'il le faut.

## Contexte

La lecture sait extraire le texte et poser des Alertes. L'Alerte dit le geste. Rien ne disait encore ce qu'est le papier : qui, quelles dates, quelles sommes. Le mot « analyse » est déjà pris par le statut « En analyse ».

## Livré

- Après une lecture utile, le même modèle que les Alertes reçoit le titre et les pages déjà extraites. Il répond par des lignes `type`, `fait | page | libellé | valeur`, et `résumé` seulement si les faits ne suffisent pas. Quatre faits au plus. Une page inconnue ou une valeur absente est ignorée. « Illégale » est écarté.
- Réponse claire : la Notice du Document est remplacée. « aucune » la retire. Erreur ou prose illisible : la Notice précédente reste, le Document devient prêt.
- Document illisible : pas de Notice. Une Copie reprend la Notice, puisqu'elle reprend le texte. Elle ne reprend pas les Alertes.
- `GET /documents/:id` et l'ouverture de la fiche renvoient la Notice au propriétaire. Les listes restent un résumé sans Notice.
- En plus de l'automatique : `POST /documents/:id/decrire` pour une Notice absente (409 si déjà présente ou pas prêt), `GET /documents/sans-notice` et `POST /documents/notices/rattraper` pour le rattrapage. Le statut de lecture ne change pas. Pas d'affichage dans cette tranche.

## Vérification

- Tests du parseur, du remplacement, de la lecture (posée avant « prêt », retirée si illisible), de la fiche, et du rattrapage. Pas encore d'essai dans le navigateur : la bande En bref et les boutons sont [#58](https://github.com/Saybz/Ordo/issues/58).

## Suite

- Afficher En bref sur la fiche, bouton Décrire, rattrapage sur Mes documents, puis ignorer un fait faux.
