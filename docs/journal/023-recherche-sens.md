# Tranche 023 — La recherche de la bibliothèque se rabat sur le sens

> **Métadonnées**  
> **Date** — 2026-10-12  
> **Branche** — `feat/search-meaning`  
> **Issues** — [#49](https://github.com/Saybz/Ordo/issues/49)  
> **Références** — [018-recherche-serveur.md](./018-recherche-serveur.md) · [022-embeddings-ask.md](./022-embeddings-ask.md) · [GLOSSARY.md](../../GLOSSARY.md) (Recherche)

## En une phrase

Si aucun mot de la barre « Mes documents » n'est dans le titre, le nom de fichier ou le texte lu, la liste montre les Documents les plus proches par le sens.

## Contexte

« Demander à Ordo » avait déjà ce secours. La barre de la bibliothèque, elle, exige que tous les mots soient présents. « Bail location appartement » restait vide alors que le bail parle de « contrat de location ». Ce n'est pas une seconde réponse rédigée : la liste habituelle suffit, et aucun modèle n'écarte les faux amis.

## Livré

- `GET /documents/recherche` : plein texte d'abord. Zéro ligne → mêmes embeddings que « Demander à Ordo » (Ollama en local), pages sous le seuil de distance 0,5, trois pages au plus par Document.
- Chaque résultat porte `byMeaning`. La page affiche alors « Aucun mot en commun… Documents les plus proches. »
- Sans embeddings, ou si l'appel échoue, la liste reste vide, comme avant.
- Les autres barres (Folder, Favoris, Non lus) ne changent pas.

## Vérification

- Tests : un mot trouvé n'appelle pas l'embedding ; zéro mot ramène les voisines, Corbeille exclue ; échec d'embedding → liste vide.
- Compte Camille : « préavis » reste le bail, sans `byMeaning` ; « bail location appartement » place le bail en tête et annonce le secours ; « gazoduc » ne renvoie rien.

## Suite

- Un modèle qui écarterait les voisins trop loin, comme la ligne `Extraits :` de « Demander à Ordo », si la liste par le sens se révèle trop large.
