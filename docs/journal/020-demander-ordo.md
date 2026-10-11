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
  - Même plein texte que la recherche : Documents actifs du User, hors Corbeille, 6 pages au plus, extrait court (~25 mots, 400 caractères) avec les mots trouvés balisés.
  - Chaque passage porte le chemin de son Folder (« Logement / Bail »), calculé en SQL, `null` à la racine.
  - Aucun passage → « Je n'ai rien trouvé dans vos documents », sans appel au modèle.
  - Sinon appel HTTP « chat completions » (pas de SDK). Le prompt exige le français, trois phrases au plus, du texte brut, une citation `[n]`, et interdit de dire qu'une clause est illégale.
  - Les `sources` renvoyées sont exactement les extraits envoyés. Le modèle ne choisit pas les documents.
  - Modèle non configuré ou en erreur : `answer: null`, les passages sont quand même renvoyés. La clé reste dans `.env`.
- **Web** : le champ de la barre du haut (masqué sous `md`) ouvre `/demander?q=`. La page reprend le champ (aussi en mobile), puis une carte « Réponse » courte et une carte par Document trouvé. Les `[n]` de la réponse sont des pastilles cliquables qui descendent jusqu'au passage. « Mes documents » accepte `?q=` pour l'état « rien trouvé ». Les deux champs proposent les questions récentes (huit au plus, dans le navigateur, effaçables).

## Choix techniques

### Le modèle ne choisit pas les citations

Parser des identifiants dans la réponse serait fragile : le modèle peut inventer un document. L'API numérote les extraits qu'elle a choisis (`[1]`, `[2]`) et renvoie cette liste telle quelle. L'utilisateur vérifie le passage, pas une référence fabriquée.

### Une question n'est pas une liste de mots-clés

La recherche de la bibliothèque exige que tous les mots soient présents. Pour une question, « quel » et « est » ne figurent pas dans le bail. Les mots vides sont retirés, les autres sont cherchés en « ou » : « quel est le préavis » trouve la page qui contient « préavis ».

### Pas d'appel quand rien n'est trouvé

Un modèle sans contexte répond souvent quand même. Ici, zéro page trouvée court-circuite l'appel : la phrase est fixe, les sources sont vides.

### Mots trop vagues, pluriels, équivalents

« documents médicaux » remontait un justificatif de domicile : le mot « document » figure sur presque toutes les pages. Les mots génériques (document, fichier, papier) ne comptent plus quand la question contient un mot plus précis. Les mots longs au pluriel sont cherchés par leur préfixe singulier (« loyers » → `loyer:*`). Quelques équivalents bornés comblent l'absence d'embeddings : « médical » cherche aussi maladie, santé, ordonnance, pharmacie, bilan.

### Une réponse courte, les preuves en dessous

La première version affichait un paragraphe qui résumait chaque passage, puis les passages eux-mêmes : la même information deux fois, et des `[3]` qu'il fallait compter à la main. La réponse est désormais bornée à trois phrases (une seule pour un mot-clé ou une adresse) ; le détail vit dans les cartes. Le Markdown éventuel du modèle (`**gras**`, listes) est interprété plutôt qu'affiché.

### L'extrait doit montrer le mot trouvé

L'extrait est coupé à deux lignes. `ts_headline` avec la configuration française réduit « préavis » à « préavi », que le préfixe ne surligne pas : l'extrait montrait alors le début de la page. L'API calcule l'extrait avec les deux configurations et garde celui qui contient un mot balisé. Le web fait commencer l'extrait peu avant ce mot. Le balisage utilise deux caractères à usage privé, découpés côté web sans HTML, et retirés avant l'envoi au modèle.

### Configuration optionnelle

L'application tourne sans clé. Seule une question qui a trouvé du texte exige le modèle. L'URL, la clé et le nom du modèle sont lus au démarrage du module. Une erreur HTTP du fournisseur n'est pas renvoyée au web (le corps pourrait contenir un détail de la clé) : la réponse vaut `null`, et les passages trouvés restent affichés plutôt que d'effacer la recherche.

## Vérification

- Tests API : question sans mot, aucun passage (modèle non appelé), extraits du propriétaire seulement et sans balises pour le modèle, passages conservés sans modèle ou si le modèle échoue, mots génériques, pluriels, corps HTTP sans clé de stockage.
- Tests web : citations `[n]` (numéros hors passages ignorés), Markdown, groupement par Document, découpage des mots trouvés sans HTML, extrait recentré.
- Compte de démonstration fictif (17 documents, Folders imbriqués) : « quel est le préavis ? » → « Le préavis est de trois mois [1] », « documents médicaux » → attestation, ordonnance, bilan ; écrans vérifiés à 375 / 768 / 1280 px.
- `pnpm check` vert.

## Pitch oral (entretien)

> On pose une question. L'API cherche dans les documents de la personne, comme la recherche, et n'envoie au modèle que quelques extraits déjà filtrés. La réponse cite ces passages. S'il n'y a rien, on ne demande rien au modèle. On ne dit pas qu'une clause est illégale : on montre la page.

## Suite

- Embeddings pour les questions qui ne partagent aucun mot avec le texte
- Historique de conversation
- Champ de la barre du haut visible sur mobile (la page `/demander` a déjà le sien)
