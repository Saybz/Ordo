# Tranche 017 — OCR des PDF scannés

> **Métadonnées**  
> **Date** — 2026-10-11  
> **Branche** — `feat/pdf-scan-ocr`  
> **Issues** — [#38](https://github.com/Saybz/Ordo/issues/38)  
> **Références** — [015-document-reading.md](./015-document-reading.md) · Glossaire Statut de lecture · [#35](https://github.com/Saybz/Ordo/issues/35)

## En une phrase

Une page PDF sans couche de texte (un scan) est maintenant rendue en image puis passée à l'OCR, au lieu de rendre le Document `illisible`.

## Contexte

La tranche 015 lisait la couche de texte des PDF natifs et passait les images importées à l'OCR. Un PDF scanné n'est qu'une suite d'images : la couche de texte est vide, donc le Document devenait `illisible`. C'était honnête techniquement, mais trompeur pour l'usage visé : les papiers administratifs arrivent souvent scannés (bail signé, avis d'imposition imprimé puis numérisé, attestation photocopiée). Sans texte, aucune future Alerte ni réponse de « Demander à Ordo » ne pourrait citer ces documents.

## Livré

- **Lecture** (`apps/api/src/reading/`)
  - `CompositeTextExtractor` : pour un PDF, lit d'abord la couche de texte page par page. Chaque page sans texte utile est rendue en PNG puis passée à l'OCR. Les pages qui ont déjà du texte le gardent.
  - Nouvel adaptateur `pdf-page-renderer.ts` : une page PDF → PNG (échelle 2, soit ~1200 px de large pour un A4).
  - `image-ocr.extractor.ts` expose `recognizeImage(bytes)`, partagé entre les images importées et les pages PDF rendues. Un seul worker Tesseract (`fra`) dans le process.
- **Inchangé**
  - `DocumentReadingService` : toujours `pret` si au moins une page a du texte utile, sinon `illisible`.
  - Contrats `@ordo/shared-types`, web, stockage. Le polling `en_analyse` déjà en place couvre une lecture plus longue.

## Choix techniques

### OCR page par page, pas « tout ou rien »

Un PDF administratif est souvent mixte : un courrier généré par un logiciel, suivi d'une annexe signée puis scannée. Décider au niveau du Document (« aucune page n'a de texte → tout OCR ») aurait perdu l'annexe dès qu'une seule page avait du texte. Le choix se fait donc page par page : page native gardée, page vide OCRisée. Un PDF natif ne paie aucun coût supplémentaire.

### La règle dans le composite, les bibliothèques dans des adaptateurs

La règle « page vide → rendu → OCR » vit dans `CompositeTextExtractor`, testée avec des adaptateurs mockés : PDF natif sans OCR, scan OCRisé, PDF mixte où seule la page vide passe par le rendu. Les adaptateurs (`pdf-text`, `pdf-page-renderer`, `image-ocr`) ne font qu'appeler les bibliothèques et sont exclus du seuil de couverture, comme le client S3.

### Une seule dépendance : `@napi-rs/canvas`

Le cadrage prévoyait aussi `pdfjs-dist`, la documentation d'`unpdf` recommandant le build officiel de PDF.js pour le rendu. Un essai a montré que le PDF.js embarqué dans `unpdf` rend correctement une page dès qu'un canvas Node est fourni. `@napi-rs/canvas` (peer optionnel déclaré par `unpdf`) suffit : binaire précompilé par plateforme, sans script postinstall, donc pas d'entrée à ajouter dans `onlyBuiltDependencies`. `pdfjs-dist` n'a pas été ajouté.

### Pas de plafond de pages pour l'instant

L'OCR coûte de l'ordre d'une seconde par page en local. La lecture est asynchrone et reprise au démarrage, donc un PDF de vingt pages scannées reste « En analyse » plus longtemps sans bloquer l'import. Un plafond (ou une file Redis) deviendra utile si de gros scans arrivent ; il n'est pas justifié pour un seul utilisateur local.

## Problèmes rencontrés

- **Fixture de test** : aucun PDF scanné n'était disponible localement. Un PDF minimal a été fabriqué à la main : une image JPEG de texte (générée avec le canvas) placée seule sur une page, sans couche de texte. Un second PDF natif minimal (police Helvetica) a servi à vérifier l'absence de régression.
- **`--watch` Nest** : le serveur de dev ne montrait pas de recompilation de l'API après l'ajout de la dépendance. La vérification réelle a donc été faite sur le build compilé (`nest build`), en CommonJS comme en production, pour s'assurer que l'import dynamique de `@napi-rs/canvas` fonctionne hors Jest.

## Vérification

- `pnpm check` vert ; tests API 112 (+2 : scan OCRisé, PDF mixte).
- Build compilé, vrais adaptateurs :
  - PDF scanné (une page image) → texte exact (« CONTRAT DE BAIL… 850 euros… 12 mars 2026 ») en ~0,9 s.
  - PDF natif → texte de la couche en ~35 ms, sans OCR.

## Pitch oral (entretien)

> Pour un PDF, l'API lit d'abord le texte que le fichier contient déjà. Si une page n'en a pas, c'est un scan : on dessine la page en image et on la passe à l'OCR, comme une photo importée. On décide page par page, parce qu'un courrier peut avoir une annexe scannée. Le navigateur ne voit rien de nouveau : le document passe de « En analyse » à « Prêt » un peu plus tard.

## Suite

- Embeddings et « Demander à Ordo » (extraits filtrés uniquement)
- Alertes automatiques à partir du texte lu
- Plafond de pages ou file de lecture si de gros scans arrivent
