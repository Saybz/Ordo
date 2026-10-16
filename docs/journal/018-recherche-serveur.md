# Tranche 018 — Recherche serveur dans le texte lu

> **Métadonnées**  
> **Date** — 2026-10-11  
> **Branche** — `feat/server-search`  
> **Issues** — [#40](https://github.com/Saybz/Ordo/issues/40)  
> **Références** — [GLOSSARY.md](../../GLOSSARY.md) (Recherche) · [015-document-reading.md](./015-document-reading.md) · [017-pdf-scan-ocr.md](./017-pdf-scan-ocr.md)

## En une phrase

La barre de « Mes documents » cherche maintenant dans toute la bibliothèque, texte lu compris, et cite chaque page trouvée avec un court extrait.

## Contexte

La recherche filtrait la liste déjà affichée, sur le titre et le nom de fichier. Elle ne voyait ni les Documents rangés dans des Folders, ni le texte que l'API lit depuis les tranches 015 et 017. Retrouver « le papier qui parle du préavis » demandait d'ouvrir les fiches une par une. Le texte étant rangé page par page en base, Postgres pouvait chercher dedans sans nouvelle brique.

C'est aussi un préalable à « Demander à Ordo » : avant qu'un modèle reçoive des extraits filtrés, l'API doit savoir retrouver les bons passages d'un User, et seulement les siens.

## Livré

- **Base** (migration `document_page_search`)
  - Extension `unaccent` et deux configurations de recherche : `ordo_fr` (racines françaises) et `ordo_simple` (mots bruts), toutes deux sans accents.
  - `DocumentPage.searchVector` : colonne `tsvector` calculée par Postgres à partir du texte, indexée en GIN. Ni la lecture ni la copie ne l'écrivent.
- **API**
  - `GET /documents/recherche?q=` (session requise), `q` validé par DTO : 2 à 200 caractères après `trim`.
  - `DocumentSearchService` : une requête SQL paramétrée qui renvoie les pages trouvées (3 au plus par Document, extrait via `ts_headline`) et les correspondances de titre ou de nom de fichier. Toujours filtrée par propriétaire et hors Corbeille. Tri : titre trouvé d'abord, puis meilleure page. 50 Documents au plus.
- **Contrat** : `documentPaths.recherche`, `documentSearchQueryLength`, `DocumentSearchResult` (= `DocumentSummary` + `pages: { page, excerpt }[]`).
- **Web**
  - « Mes documents » : dès 2 caractères, résultats serveur à la place de la liste, avec l'emplacement en sous-titre (« Impôts / 2026 ») et « Page N « extrait » » sous la ligne. Folders trouvés par leur nom dans tout l'arbre, accents ignorés.
  - Pause de 300 ms après la frappe ; une réponse arrivée après une nouvelle saisie est ignorée (requête annulée).
  - Les autres barres (Folder, Favoris, Non lus) restent des filtres locaux.

## Choix techniques

### Postgres plutôt qu'un moteur de recherche

Un seul User local, quelques centaines de pages : un index GIN suffit. Meilisearch ou Elasticsearch auraient ajouté un service Docker, une synchronisation et une seconde copie du texte à protéger. Aucune dépendance npm n'a été ajoutée.

### Deux configurations, parce que la racinisation française est incohérente

Le dictionnaire Snowball français réduit « loyers » à `loyer`, mais « loyer » à `loi`. Avec la seule configuration `french`, chercher « loyer » ne trouvait pas « Loyers mensuels ». La colonne indexe donc les racines **et** les mots bruts ; la requête combine une recherche française et une recherche par préfixe sur les mots bruts (« loyer » trouve « loyers »). Les deux chemins ont été vérifiés dans les deux sens, accents compris.

### Accents retirés par le dictionnaire, pas par une fonction

Une première version enveloppait `unaccent()` dans une fonction maison avant `to_tsvector`. L'extrait (`ts_headline`) relit le texte d'origine : il n'y retrouvait plus « préavis » et renvoyait le début de la page. Mettre `unaccent` dans la chaîne de dictionnaires des configurations corrige les deux : la recherche ignore les accents, et l'extrait se centre sur le mot trouvé en gardant les accents.

### Un court extrait, pas le texte

Jusqu'ici, aucun texte lu ne partait vers le web. Montrer « Page 2 « …un préavis de trois mois… » » rend un résultat vérifiable sans ouvrir la fiche ; l'extrait (~20 mots, sans balises) ne part qu'au propriétaire. Le texte complet reste dans l'API. L'extrait est affiché comme texte par React, sans HTML injecté.

### La syntaxe de recherche ne vient jamais de l'utilisateur

`websearch_to_tsquery` accepte n'importe quelle saisie. La requête par préfixe, elle, est construite par l'API avec les seules lettres et chiffres de la saisie (10 mots au plus). Toutes les valeurs passent en paramètres liés (`Prisma.sql`) ; un test vérifie qu'une saisie de type `'; DROP TABLE` reste une valeur.

### Prisma et une colonne qu'il ne sait pas décrire

Prisma ne génère pas de colonne calculée. La migration a été écrite à la main et le champ déclaré `Unsupported("tsvector")` avec l'expression exacte que Prisma relit (`dbgenerated(...)`). Sans cette expression, le prochain `migrate dev` aurait proposé de supprimer la valeur calculée. Un `migrate dev --create-only` produit désormais une migration vide.

## Problèmes rencontrés

- **Deux réécritures de la migration** (racinisation, puis extraits) avant le premier commit. Elle n'avait été appliquée qu'en local : retour arrière ciblé en SQL (colonne, index, ligne `_prisma_migrations`), sans réinitialiser la base.
- **API du serveur de dev arrêtée** : le `--watch` de Nest avait compilé pendant une régénération du client Prisma et restait bloqué sur des erreurs de types périmées. La vérification navigateur a utilisé une API temporaire lancée à côté, arrêtée ensuite. Relancer `pnpm dev` suffit.

## Vérification

- `pnpm check` vert ; tests API (service de recherche, contrôleur), contrats et web.
- Postgres réel, données de test créées puis supprimées : « preavis », « électricite », « loyer », « trois mois » trouvent la bonne page avec un extrait centré ; « bail » trouve par le titre ; le Document d'un autre User et un Document en Corbeille n'apparaissent jamais ; « gaz » ne trouve rien.
- Navigateur, compte réel : « facture » trouve aussi un ticket par son texte ; « impot » trouve le Folder « Impôts » ; un Document rangé dans un Folder affiche son emplacement. États recherche en cours, aucun résultat, retour à la liste. Vérifié à 375 / 768 / 1280 px.

## Pitch oral (entretien)

> La barre de recherche interroge l'API, qui cherche dans le texte lu de tous les documents de la personne, avec Postgres. On ignore les accents et on tolère le pluriel. Chaque résultat dit à quelle page le mot apparaît et en montre un court extrait, pour qu'on puisse vérifier sans ouvrir la fiche. Le texte complet ne quitte pas l'API. C'est la même brique qui choisira plus tard les extraits envoyés au modèle.

## Suite

- Relire les Documents `illisible` importés avant l'OCR des scans (tranche 017) : ils n'ont pas de texte, donc la recherche ne les trouve que par leur titre.
- Embeddings et « Demander à Ordo », en réutilisant ce filtrage par propriétaire.
- Filtres Statut / Type de la maquette.
