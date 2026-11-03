# Tranche 041 — Scan mobile (PWA) : multipage + recadrage

> **Métadonnées**  
> **Date** — 2026-10-20  
> **Branche** — `feat/scan-pwa-mobile`  
> **Issues** — [#85](https://github.com/Saybz/Ordo/issues/85) · [#86](https://github.com/Saybz/Ordo/issues/86) · [#87](https://github.com/Saybz/Ordo/issues/87) · [#88](https://github.com/Saybz/Ordo/issues/88) · [#89](https://github.com/Saybz/Ordo/issues/89)

## En une phrase

Depuis le téléphone, on photographie des pages, on les recadre, et Ordo en fait un Document PDF via l’import existant.

## Contexte

Rangement et Boîte étaient livrés. Il manquait un moyen simple de déposer un papier depuis un mobile, sans page Outils PDF ni app native. La web n’avait ni manifest PWA ni flux caméra.

## Livré

- PWA installable : `app/manifest.ts`, icônes sous `public/icons/`, meta `theme-color` / apple-web-app. Pas de service worker offline.
- **Importer** ouvre un menu : **Scanner** → `/scanner` (option `?folderId=`) ; **Fichier** → sélecteur PDF/image de l’appareil.
- Session : appareil photo (`capture=environment`) ou galerie → recadrage manuel (rectangle + coins) → liste de pages (réordonner, supprimer) → assemblage PDF client (`pdf-lib`) → `POST /documents`.
- JPEG redimensionné (long côté 1800, qualité ~0,82) ; plafond 20 Mo ; HEIC refusé avec message explicite.
- Document créé en `source: manuel`, Non lu ; dialog de rangement à la racine comme pour l’import.
- Glossaire **Scanner**, `CLAUDE.md`, `docs/design/responsive.md`, tests `scan-image` / `scan-assemble-pdf`.

## Choix

Un PDF unique plutôt que N images : multipage = un Document ; le pipeline OCR PDF scanné existait déjà. Le recadrage reste manuel (pas de détection de bords) pour limiter poids, libs et dette. L’API n’a pas changé : le web envoie un PDF comme un import classique. `pdf-lib` est côté web uniquement (assemblage local, pas d’accès MinIO).

## Vérification

- `pnpm --filter @ordo/web test` (dont assemblage PDF et clamp crop).
- `pnpm --filter @ordo/web typecheck` et `lint`.
- À vérifier sur appareil : « Ajouter à l’écran d’accueil », prise de photo, import et pastille Nouveau.

## Suite

- Détection de coins / perspective (phase ultérieure).
- Offline / file d’attente si le réseau coupe pendant le scan.
- Pastille ou `source: scan` si le besoin produit apparaît.
