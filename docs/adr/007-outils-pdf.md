# ADR 007 — Un Outil produit un nouveau Document ; une Signature n’en est pas un

Les Outils PDF (Signer, Compresser) agissent sur un Document source et déposent toujours un **nouveau Document** dans la bibliothèque (même Emplacement que la source, ou racine). L’original n’est jamais écrasé. Le résultat est Non lu et entre dans le pipeline de lecture / Notice comme un import manuel. Pas d’appel modèle.

Une **Signature** (tracé ou PNG) est une entité User-owned hors bibliothèque : octets PNG dans MinIO, métadonnées en Postgres. Elle n’est pas un Document (pas de Notice, pas d’Alerte, pas de vue Mes documents). Le web ne reçoit jamais de clé MinIO — seulement une URL signée courte pour l’aperçu.

## Compression

Le seam public est `compressPdf(bytes, level) → Buffer` (appelé uniquement par l’API). L’adapter **perso** utilise **Ghostscript** (`gs`, `-dSAFER`) : presets Distiller `/printer` · `/ebook` · `/screen` (peu / moyen / beaucoup), JPEGQ distincts, et `-dPassThroughJPEGImages=false` pour forcer le ré-encodage (sinon les niveaux convergent). Le texte vectoriel n’est pas rasterisé page entière.

Si `gs` est absent (dev local) ou échoue, un adapter Node de secours ré-encode les images XObject (JPEG / RGB·Gray). Forcer le secours : `ORDO_COMPRESS_ENGINE=images`. Binaire : `GHOSTSCRIPT_BIN` (défaut `gs`).

Ghostscript Artifex est sous **AGPL** : acceptable en usage perso self-hosté. Avant une offre SaaS / redistribution, retirer GS ou obtenir une licence commerciale, et brancher un autre adapter derrière le même seam (Node DPI, worker, API tierce).

## Conséquences

- Signer / Compresser = écriture structurelle → garde démo (`assertDemoAllowsWrite`).
- Max de Signatures par User (plafond produit) pour éviter le stockage sans borne.
- « Beaucoup » peut dégrader la lisibilité OCR du nouveau Document — acceptable et documenté.
- Image API Docker : paquet `ghostscript` dans le stage runner.
- Un résultat plus lourd que la source n’est pas conservé (GS peut gonfler un PDF déjà minuscule) ; l’API refuse alors la création.
