# Tranche 052 — Boîte mail : page à statut et preuves

> **Métadonnées**  
> **Date** — 2026-10-25  
> **Issues** — polish hors ticket (suite [#79](https://github.com/Saybz/Ordo/issues/79) / [#80](https://github.com/Saybz/Ordo/issues/80))  
> **Commits** — à poser  
> **Références** — [ADR 006](../adr/006-boite-gmail-lecture-seule.md) · [components.md](../design/components.md) § Boîte mail

## En une phrase

La page `/boite` connectée montre un **compte vivant** (dernier relevé, compteur) et les **preuves** (récents issus du mail), avec Relever comme seul CTA fort.

## Contexte

L’écran se limitait à une adresse, un paragraphe répété et deux boutons au même poids. Une fois Gmail lié, la page ne disait ni « où j’en suis », ni « qu’est-ce que ça a produit ».

## Livré

- **API** — `Boite.lastReleveAt` ; `GET /boites` enrichit `connectedAt`, `lastReleveAt`, `mailDocumentCount`, `recentMail` (5) ; chaque `POST /boites/relever` pose `lastReleveAt`
- **Web** — carte compte (pastille Connectée, meta, CTA plein largeur, Déconnecter en lien) ; section Récemment importés / empty ; intro sans doublon
- **Docs** — `components.md` ; tests service Boîte

## Choix techniques

Le statut reste sur `GET /boites` (pas d’endpoint list dédié) : une seule lecture pour peindre la page. Les récents sont des `DocumentSummary` `source: gmail` hors Corbeille — le web n’invente pas la provenance.

## Comment l’expliquer (oral)

« Sur Boîte, tu vois si c’est connecté, quand tu as relevé, combien de docs viennent du mail, et les cinq derniers. Le gros bouton c’est Relever ; Déconnecter est un lien. »

## Suite

Éventuel horodatage relatif (« il y a 2 h ») ; filtre Mes documents « Mail » si le besoin revient.
