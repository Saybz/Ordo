# Tranche 113 — Brouillon Gmail (Documents en PJ)

Date : 2026-11-27  
Issues : [#169](https://github.com/Saybz/Ordo/issues/169)

## Résumé

Depuis la fiche ou le mode sélection, Ordo crée un **brouillon** dans une Boîte Gmail connectée, avec un ou plusieurs Documents en pièces jointes. L’utilisateur envoie depuis Gmail. Ordo n’appelle pas l’envoi.

## Contexte

La Boîte ne faisait que relever. Besoin d’expédier des papiers **depuis l’adresse connectée**, pas depuis un SMTP Ordo. Choix produit : brouillon (`gmail.compose`), pas `messages.send`.

## Livré

- Amendement [ADR 006](../adr/006-boite-gmail-lecture-seule.md) + glossaire / CLAUDE
- OAuth `gmail.readonly` + `gmail.compose` ; reconnect pour les Boîtes anciennes
- `POST /boites/:id/brouillons` : ownership, MIME sécurisé (anti-CRLF), plafonds 10 docs / 20 Mo, `drafts.create`
- Web : dialog Envoyer (fiche, ⋮, dock sélection) ; toast **Ouvrir dans Gmail**

## Comment l’expliquer (oral)

« Tu coches tes documents, Envoyer, tu choisis ta Gmail, destinataire et objet : Ordo pose un brouillon chez toi. Tu ouvres Gmail, tu relis, tu envoies. Ordo ne clique jamais sur Envoyer à ta place. »

## Suite

- Vérifier le deep-link compose Gmail selon les comptes
- Bannière proactive « reconnecter pour Envoyer » si on détecte le scope manquant sans attendre l’erreur 403
