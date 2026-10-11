# Tranche 019 — Relire un Document Illisible

> **Métadonnées**  
> **Date** — 2026-10-11  
> **Branche** — `feat/reread-illisible`  
> **Issues** — [#42](https://github.com/Saybz/Ordo/issues/42)  
> **Références** — [017-pdf-scan-ocr.md](./017-pdf-scan-ocr.md) · [015-document-reading.md](./015-document-reading.md)

## En une phrase

Un Document encore « Illisible » peut être relancé en lecture depuis sa fiche, sans réimporter le fichier.

## Contexte

Les scans importés avant l'OCR des PDF (tranche 017) étaient restés `illisible`. Le pipeline sait maintenant les lire, mais rien ne le redéclenchait. La recherche ne les trouvait que par le titre. Réimporter aurait dupliqué les octets et perdu Favori / Alertes / Emplacement.

## Livré

- **API** : `POST /documents/:id/relire` (session, propriétaire, hors Corbeille).
  - `updateMany` conditionnel : ne passe en `en_analyse` que si le statut est encore `illisible`. Si `count = 0` → 409, aucun `schedule`.
  - Puis `reading.schedule` : même extracteur que l'upload (PDF natif + OCR des pages vides).
- **Web** : bouton **Relire** dans le panneau Informations de la fiche, visible seulement si statut Illisible ; désactivé pendant l'appel ; le polling existant suit `en_analyse` → `pret` / `illisible`.
- **Contrat** : `documentPaths.relire`.

## Choix techniques

### Verrou en base, pas seulement le bouton

Deux clics rapides (ou deux onglets) pourraient planifier deux lectures. La condition `readingStatus = illisible` dans le `UPDATE` garantit qu'une seule requête gagne ; les autres reçoivent 409. Le bouton désactivé évite le cas fréquent ; le verrou couvre le reste.

### Seulement `illisible`

Relire un Document déjà `prêt` (après une amélioration OCR) reste utile plus tard. Cette tranche cible le cas concret : scans bloqués. Élargir aurait demandé une confirmation (« remplacer le texte déjà lu ? ») hors périmètre.

## Vérification

- Tests API (reread : claim + schedule, 409, 404) et contrôleur.
- `pnpm check` vert.

## Pitch oral (entretien)

> Un scan importé avant qu'on sache faire l'OCR restait « Illisible ». Sur la fiche, Relire remet le document en analyse et relance le même pipeline qu'à l'import. En base, on ne prend le verrou que si le statut est encore Illisible : un double-clic ne lance pas deux lectures.

## Suite

- Relire un Document déjà prêt (optionnel, avec confirmation)
- Embeddings / « Demander à Ordo »
