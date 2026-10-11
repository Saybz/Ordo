# Tranche 022 — Secours par le sens pour « Demander à Ordo »

> **Métadonnées**  
> **Date** — 2026-10-12  
> **Branche** — `feat/ask-ordo`  
> **Issues** — [#47](https://github.com/Saybz/Ordo/issues/47)  
> **Références** — [020-demander-ordo.md](./020-demander-ordo.md) · [021-extraits-pertinents.md](./021-extraits-pertinents.md) · [GLOSSARY.md](../../GLOSSARY.md)

## En une phrase

Quand aucun mot de la question ne figure sur une page, « Demander à Ordo » prend les pages les plus proches par le sens, puis le même modèle répond et filtre avec `Extraits :`.

## Contexte

Le plein texte et les synonymes bornés couvrent « préavis », « loyers », « médical ». Une question qui reformule sans reprendre les mots du papier (« bail location appartement ») s'arrêtait sur « Je n'ai rien trouvé », sans appel au modèle. Remplacer le plein texte par des vecteurs aurait coûté plus cher à chaque question. Les embeddings n'interviennent qu'en secours.

## Livré

- Postgres : image `pgvector/pgvector:pg16`, extension `vector`, colonne `DocumentPage.embedding` en 768 dimensions.
- Fin de lecture : chaque page lue est vectorisée (titre + texte). Les pages déjà en base le sont au moment d'une question de secours, par paquets bornés.
- Client HTTP `POST /embeddings` (pas de SDK). Config séparée du chat : `ORDO_EMBEDDING_BASE_URL` + `ORDO_EMBEDDING_MODEL` (clé optionnelle). En démo locale : Ollama + `nomic-embed-text` ; le chat peut rester sur Groq.
- `POST /ask` : plein texte d'abord ; zéro page → voisines par distance cosinus, six au plus, distance &lt; 0,5. Au-delà, phrase fixe. Extrait sans mot surligné : début de page.
- Préfixes Nomic `search_document:` / `search_query:` : sans eux, une question et une page ne se rejoignent pas.
- La recherche de « Mes documents » reste lexicale.

## Choix

Une URL d'embeddings distincte du chat évite de forcer le même fournisseur. Groq sert le chat mais n'expose pas de modèle d'embeddings sur le catalogue de la clé utilisée ; Ollama comble le trou en local, gratuitement. Le modèle ne reçoit toujours que les extraits déjà choisis. Échec d'embedding : « rien trouvé », le plein texte continue.

## Vérification

- Tests unitaires : config, client HTTP, écriture bornée, secours uniquement si le plein texte est vide, lecture qui ignore un échec de vectorisation.
- Compte Camille : « quel est le préavis ? » reste lexical ; « bail location appartement » trouve le bail ; « gazoduc » ne force pas six voisins lointains.

## Suite

- Embeddings éventuels sur la barre de « Mes documents ».
- Re-vectoriser si le modèle d'embeddings change (la colonne n'a pas de version).
