# Tranche 020 — Demander à Ordo (extraits filtrés)

> **Métadonnées**  
> **Date** — 2026-10-11  
> **Branche** — `feat/ask-ordo`  
> **Issues** — [#44](https://github.com/Saybz/Ordo/issues/44)  
> **Références** — [GLOSSARY.md](../../GLOSSARY.md) (Demander à Ordo) · [018-recherche-serveur.md](./018-recherche-serveur.md) · règle sécurité « extraits déjà filtrés »

## En une phrase

Une question posée dans la barre du haut reçoit une réponse rédigée à partir des passages des documents de l'utilisateur, chacun cité avec sa page.

## Contexte

La recherche (tranche 018) retrouve déjà des pages, mais elle renvoie une liste. « Demander à Ordo » doit répondre en français et montrer d'où vient la réponse. Les embeddings auraient couvert les questions qui ne reprennent aucun mot du document. Ils demandent une extension Postgres et un second index. La recherche plein texte suffit pour cette première tranche : le modèle ne voit que ce que l'API a déjà filtré.

## Livré

- **API** `POST /ask` (session).
  - Même plein texte que la recherche : Documents actifs du User, hors Corbeille, 6 pages au plus, extrait borné (~60 mots, 600 caractères).
  - Aucun passage → « Je n'ai rien trouvé dans vos documents », sans appel au modèle.
  - Sinon appel HTTP « chat completions » (pas de SDK). Le prompt exige le français, une citation `[n]`, et interdit de dire qu'une clause est illégale.
  - Les `sources` renvoyées sont exactement les extraits envoyés. Le modèle ne choisit pas les documents.
  - Sans `ORDO_LLM_BASE_URL`, `ORDO_LLM_API_KEY` et `ORDO_LLM_MODEL` : 503 dès qu'un passage existe. La clé reste dans `.env`.
- **Web** : le champ de la barre du haut (masqué sous `md`) ouvre `/demander?q=`. La page affiche la réponse et les passages, avec un lien vers la fiche.

## Choix techniques

### Le modèle ne choisit pas les citations

Parser des identifiants dans la réponse serait fragile : le modèle peut inventer un document. L'API numérote les extraits qu'elle a choisis (`[1]`, `[2]`) et renvoie cette liste telle quelle. L'utilisateur vérifie le passage, pas une référence fabriquée.

### Une question n'est pas une liste de mots-clés

La recherche de la bibliothèque exige que tous les mots soient présents. Pour une question, « quel » et « est » ne figurent pas dans le bail. Les mots vides sont retirés, les autres sont cherchés en « ou » : « quel est le préavis » trouve la page qui contient « préavis ».

### Pas d'appel quand rien n'est trouvé

Un modèle sans contexte répond souvent quand même. Ici, zéro page trouvée court-circuite l'appel : la phrase est fixe, les sources sont vides.

### Configuration optionnelle

L'application tourne sans clé. Seule une question qui a trouvé du texte exige le modèle. L'URL, la clé et le nom du modèle sont lus au démarrage du module. Une erreur HTTP du fournisseur devient un 502 générique : le corps de la réponse n'est pas renvoyé au web (il pourrait contenir un détail de la clé).

## Vérification

- Tests API : question sans mot, aucun passage (modèle non appelé), extraits du propriétaire seulement, 503 sans configuration, corps HTTP sans clé de stockage.
- `pnpm check` vert.

## Pitch oral (entretien)

> On pose une question. L'API cherche dans les documents de la personne, comme la recherche, et n'envoie au modèle que quelques extraits déjà filtrés. La réponse cite ces passages. S'il n'y a rien, on ne demande rien au modèle. On ne dit pas qu'une clause est illégale : on montre la page.

## Suite

- Embeddings pour les questions qui ne partagent aucun mot avec le texte
- Historique de conversation
- Champ visible sur mobile
