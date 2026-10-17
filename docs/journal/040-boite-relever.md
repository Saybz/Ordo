# Tranche 040 — Boîte Gmail : relever les pièces jointes

> **Métadonnées**  
> **Date** — 2026-10-17  
> **Branche** — `feat/boite-gmail`  
> **Issues** — [#80](https://github.com/Saybz/Ordo/issues/80) · carte [#78](https://github.com/Saybz/Ordo/issues/78)  
> **Références** — [ADR 006](../adr/006-boite-gmail-lecture-seule.md) · [039-boite-connexion.md](./039-boite-connexion.md)

## En une phrase

Un relevé manuel lit Gmail et dépose les pièces jointes acceptées à la racine, sans écrire dans la boîte.

## Contexte

La connexion (#79) stockait le jeton. Il manquait encore le passage des pièces jointes vers la bibliothèque.

## Livré

- `POST /boites/relever` : jusqu'à 50 messages avec pièce jointe. Les messages déjà vus sont ignorés.
- Table `BoiteMessage` : `ownerId` + `gmailMessageId`. Déconnecter efface aussi ces lignes.
- PDF, PNG, JPEG, WebP, 20 Mo → `DocumentsService.upload` à la racine (`source: gmail`), Non lus, puis lecture et rangement proposé.
- Pastilles **Nouveau** et **Mail** dans les listes ; vue Non lus.
- Page `/boite` : bouton **Relever les pièces jointes** et toast du nombre importé.

## Choix

Toujours `gmail.readonly`. Pas de libellé dans Gmail. Le relevé est manuel (comme un rattrapage), pas un cron. Une PJ hors type ou trop lourde est ignorée ; le message est quand même marqué vu pour ne pas boucler.

## Vérification

- Un message déjà vu n'est pas relu.
- Une PJ ZIP n'est pas importée ; un PDF l'est.
- Sans Boîte connectée : 404.
- Les parties MIME imbriquées sont trouvées.

## Suite

- Relevé périodique ou à la connexion, si le besoin apparaît.
