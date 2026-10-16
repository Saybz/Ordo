# Tranche 015 — Lecture du document (texte + statut)

> **Métadonnées**  
> **Date** — 2026-10-11  
> **Branche** — `feat/document-reading`  
> **Issues** — [#35](https://github.com/Saybz/Ordo/issues/35)  
> **Références** — Glossaire Statut de lecture · [#7](https://github.com/Saybz/Ordo/issues/7) upload MinIO · suite de la bibliothèque MVP

## En une phrase

Après l'import, l'API lit le Document en arrière-plan, range le texte page par page, et fait passer le Statut de lecture de `en_analyse` à `pret` ou `illisible` — sans exposer le texte ni la clé MinIO au web.

## Contexte

L'upload posait un Document en `en_analyse` et s'arrêtait. Les pastilles UI existaient déjà ; rien ne les faisait évoluer. Sans texte stocké, ni les alertes automatiques ni « Demander à Ordo » n'auraient de matière à citer (document + page). Cette tranche ouvre la lecture sans encore brancher le LLM ni les embeddings.

## Livré

- **Stockage**
  - `getObject` côté client S3 / `StorageService` : l'API relit les octets pour la lecture ; le web n'y a jamais accès.
  - Table Prisma `DocumentPage` (`documentId`, `page`, `text`) ; cascade à la destruction du Document.
- **Lecture** (`apps/api/src/reading/`)
  - `DocumentReadingService.process` : getObject → extracteur → pages + statut.
  - Seam `TextExtractor` : PDF natif via `unpdf` (couche texte) ; PNG / JPEG / WebP via `tesseract.js` (OCR français).
  - Déclenchement après `POST /documents` (async, ne bloque pas la réponse).
  - Au démarrage Nest : reprise des Documents actifs encore `en_analyse`.
  - Copie : les pages suivent ; si la source est encore `en_analyse`, la copie est aussi planifiée.
- **Web**
  - Polling silencieux (~2 s, premier tick immédiat) tant qu'un Document affiché est `en_analyse`.
  - Après import : rechargement des listes **sans** basculer en « Chargement… », pour que le statut passe à `pret` / `illisible` sans refresh de page.
- **Hors tranche (volontaire)**
  - OCR des PDF scannés (sans couche texte) → `illisible` pour l'instant.
  - LLM, alertes auto, embeddings / vecteurs, file Redis (BullMQ), exposition du texte au web.

## Choix techniques

### Async dans le process API, pas de file Redis

L'OCR peut durer plusieurs secondes. Bloquer l'upload bloquerait le bouton Importer. Redis sert déjà aux sessions ; une file BullMQ aurait ajouté une pièce d'infra pour un seul utilisateur en local. Contrepartie : un redémarrage pendant la lecture laisse un Document en `en_analyse` — d'où la reprise au démarrage.

### Texte par page, jamais dans `DocumentSummary`

Les Alertes citent déjà une page. Ranger le texte page par page prépare les citations et, plus tard, le découpage en passages pour les embeddings. Le contrat public ne change pas : pas de fuite de contenu brut vers le navigateur.

### PDF scannés reportés

Un PDF natif a une couche de texte ; un scan n'est qu'une suite d'images. L'OCR des scans exige un rendu de pages (dépendances lourdes). Les marquer `illisible` est honnête pour cette tranche, trompeur pour un papier admin scanné — tranche suivante dédiée.

### Dépendances `unpdf` et `tesseract.js`

Réécrire un lecteur PDF ou brancher un binaire Tesseract système alourdirait l'environnement local. Les deux paquets passent la `trustPolicy` pnpm ; le script postinstall de tesseract (pub Open Collective) reste ignoré sans impact.

## Problèmes rencontrés

- **Lint `unbound-method`** sur `expect(extractor.extract)` : le mock a été sorti en `const extract = jest.fn()` pour satisfaire la règle sans affaiblir le test.
- **Couverture** : les adaptateurs PDF/OCR (appels libs externes) sont exclus du seuil Jest comme le client S3 ; le comportement observable est testé via le service et l'extracteur composite mocké.

## Vérification

- Tests API verts (106) ; lint / typecheck API et web verts.
- Smoke local : upload du PDF « Dummy PDF file » → réponse `en_analyse`, puis `pret` ; une `DocumentPage` page 1 avec le texte ; réponse GET sans `storageKey` ni pages.

## Pitch oral (entretien)

> L'utilisateur importe un fichier ; l'API répond tout de suite « En analyse », puis lit MinIO en arrière-plan. Un PDF natif donne sa couche de texte ; une photo passe par l'OCR. S'il y a du texte utile, le document devient « Prêt », sinon « Illisible ». Le texte reste en base, page par page, pour les futures citations — le navigateur ne le voit pas. Au redémarrage, on reprend ce qui était encore en analyse.

## Suite

- OCR des PDF scannés
- Embeddings + « Demander à Ordo » (extraits filtrés uniquement)
- Alertes automatiques à partir du texte lu
