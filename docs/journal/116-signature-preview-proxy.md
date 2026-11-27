# Tranche 116 — Aperçu Signature via proxy session

Date : 2026-11-27  
Issues : bug prod (aperçu Signature = icône photo)

## Résumé

L’aperçu d’une Signature en prod affichait une icône image cassée. Le web recevait une **URL MinIO présignée** vers `minio:9000`, injoignable depuis le navigateur. Comme pour les Documents, le PNG passe maintenant par l’API (`GET /signatures/:id/fichier`) avec le cookie de session.

## Contexte

Les Documents avaient déjà ce pattern (`…/fichier` en StreamableFile). Les Signatures (tranche 104) avaient gardé le presign MinIO — OK en local si MinIO est exposé, cassé derrière Compose prod.

## Livré

- `signaturePaths.fichier` + stream PNG (ownership vérifié)
- `download` renvoie le chemin API relatif, plus de `presignGetObject`
- Web : `resolveSignatureFileUrl` pour `<img>` (Signer + liste)

## Comment l’expliquer (oral)

« L’aperçu ne télécharge plus chez MinIO depuis ton téléphone : Ordo sert le PNG via l’API, comme un Document. »
