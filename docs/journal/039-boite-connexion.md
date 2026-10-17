# Tranche 039 — Boîte Gmail : connexion en lecture seule

> **Métadonnées**  
> **Date** — 2026-10-17  
> **Branche** — `feat/boite-gmail`  
> **Issues** — [#79](https://github.com/Saybz/Ordo/issues/79) · carte [#78](https://github.com/Saybz/Ordo/issues/78)  
> **Références** — [ADR 006](../adr/006-boite-gmail-lecture-seule.md) · [GLOSSARY.md](../../GLOSSARY.md) (Boîte)

## En une phrase

Un User peut connecter Gmail en lecture seule ; le jeton ne quitte pas l'API.

## Contexte

Les Documents n'arrivaient que par un import manuel. La phase suivante relève les pièces jointes. Avant de lire le courrier, il faut une connexion que le web ne peut pas voler.

## Livré

- `GET /boites` : la connexion est-elle possible, et quelle adresse. Pas de jeton.
- `GET /boites/gmail/autoriser` : l'URL Google. Le retour chiffre le jeton de rafraîchissement (AES-256-GCM) et redirige vers `/boite`.
- `DELETE /boites` : efface la ligne.
- Menu du compte → **Boîte mail**. Sans client Google ou sans clé, la page dit que ce n'est pas activé.
- Annulation, expiration ou échec : une phrase, sans le détail renvoyé par Google.

## Choix

La portée est `gmail.readonly`. Un libellé « Ordo » dans Gmail a été écarté : il faudrait modifier la boîte. Les messages déjà relevés seront mémorisés dans Ordo. Pas de SDK : l'API appelle Google en HTTP. Sans configuration, la connexion reste indisponible plutôt que de stocker un jeton en clair.

## Vérification

- Le jeton chiffré ne contient pas le secret, et une autre clé ne l'ouvre pas.
- Un retour signé pour un autre User ne stocke rien.
- Un échec Google ne crée pas de ligne.
- Le statut ne sélectionne que l'adresse.

## Suite

- Relever les pièces jointes et les déposer comme des Documents à la racine, pour que le rangement proposé s'en charge.
