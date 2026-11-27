# Tranche 115 — Partager des Documents (PWA / Web Share)

Date : 2026-11-27  
Issues : [#174](https://github.com/Saybz/Ordo/issues/174)

## Résumé

Depuis la PWA iPhone (ou tout navigateur qui expose la feuille système), on peut **Partager** un ou plusieurs Documents vers Messages, Mail, Fichiers, Instagram (si l’app accepte le type), etc. Ordo ne crée pas de lien public : il envoie le **fichier** déjà protégé par la session.

## Contexte

Télécharger puis rouvrir Fichiers pour partager est long sur mobile. La Web Share API Level 2 (`navigator.share({ files })`) ouvre la feuille iOS / Android depuis une PWA en écran d’accueil. Instagram et d’autres apps restent libres d’accepter ou non PDF / multi-fichiers.

## Démarche

1. Réutiliser le même proxy session que « Télécharger » (`GET` fichier → `Blob` → `File`) — pas de clé MinIO, pas d’URL signée exposée au web.
2. Détecter `navigator.canShare({ files })` côté client ; masquer l’entrée si indisponible (desktop sans share sheet).
3. Brancher **Partager…** dans le ⋮ Document et **Partager** dans le dock de sélection (plafond 20, comme le bulk download).
4. Documenter la phase journal « Outils, partage et actions groupées » (103+) pour regrouper outils PDF, sélection, brouillon Gmail et ce partage.

## Livré

- `fetchLibraryDocumentFile` partagé téléchargement / partage
- `shareLibraryDocuments` + `useCanShareFiles`
- Menu ⋮ + dock sélection
- Toasts : message centré, 2 lignes max ; titres liste en `line-clamp-2`
- Phase 9 dans `phases.mjs` + index README (phase 8 bornée à 102)

## Choix techniques

| Choix                      | Pourquoi                                                               |
| -------------------------- | ---------------------------------------------------------------------- |
| Fichiers, pas URL          | Documents privés ; pas d’endpoint public                               |
| Même proxy que Télécharger | Ownership déjà vérifié côté API                                        |
| Masquer si `!canShare`     | Évite un toast systématique sur desktop Safari / Firefox sans fichiers |
| AbortError → silence       | L’utilisateur a fermé la feuille                                       |
| Plafond 20                 | Mémoire mobile + cohérence avec le téléchargement groupé               |

## Comment l’expliquer (oral)

« Sur l’iPhone en PWA, tu coches tes papiers ou tu ouvres le ⋮, Partager : Ordo charge le fichier comme pour un téléchargement, et iOS te propose Messages, Mail, Instagram… On n’envoie jamais un lien Ordo ouvert à tout le monde. »

## Suite

- Retour d’usage multi-fichiers vers Instagram / WhatsApp
- Option « Partager le lien » seulement si un jour un partage sécurisé à durée limitée existe
