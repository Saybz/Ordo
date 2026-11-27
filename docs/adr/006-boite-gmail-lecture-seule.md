# ADR 006 — Une Boîte Gmail : relevé + brouillons, pas d’envoi

Un User peut connecter une ou plusieurs boîtes Gmail pour que les pièces jointes deviennent des Documents, et pour **créer un brouillon** (Documents en pièces jointes) que l’utilisateur envoie lui-même dans Gmail. L'accès est OAuth, portées `gmail.readonly` et `gmail.compose`, sans mot de passe et sans SDK : l'API parle à Google par HTTP. Le jeton de rafraîchissement est chiffré (AES-256-GCM) avec une clé qui reste dans l'environnement de l'API. Le web ne reçoit que l'adresse, le dossier cible et l'activité de relevé — jamais le jeton. Déconnecter efface la ligne Boîte (les Documents déjà importés restent).

Chaque Boîte peut être liée à un Folder du propriétaire : le relevé y dépose les pièces. Sans lien (`folderId` null), le dépôt va à la racine « Mes documents ». Si le Folder est supprimé, le lien repasse à null (SetNull).

**Ordo n’appelle pas `messages.send`** : pas d’envoi automatique. Créer un brouillon (`drafts.create`) est le seul écriture Gmail autorisée. Les messages déjà relevés sont mémorisés par leur identifiant Gmail pour **User + adresse** (pas seulement la ligne Boîte). Sans client Google ou sans clé de chiffrement, la connexion reste indisponible. Une application Google de test fait expirer le jeton au bout de sept jours : il faudra reconnecter. Les Boîtes connectées avant l’élargissement de portée doivent **reconnecter** pour obtenir `gmail.compose`.

## Décision (amendement 2026-10-25)

Plusieurs Boîtes par User (unique `ownerId` + `email`). Une seule Boîte par adresse Gmail pour un même User.

## Décision (amendement 2026-11-03)

Le relevé ignore le chrome des mails HTML : images `inline` ou avec Content-ID, images &lt; 40 Ko, noms marketing (`logo`, `banner`, …). Les PDF restent importés quelles que soient disposition et taille (dans la limite 20 Mo). Le message est quand même marqué vu si toutes les PJ sont écartées.

## Décision (amendement 2026-11-26)

Déconnecter effaçait aussi `BoiteMessage` (CASCADE) → après reconnexion, le relevé réimportait les mêmes pièces. La mémoire des messages vus est désormais durable : clé `(ownerId, email, gmailMessageId)` ; `boiteId` devient optionnel (`ON DELETE SET NULL`). Au reconnect de la même adresse, les lignes orphelines sont rattachées à la nouvelle Boîte.

Empreinte fichier (`Document.contentHash`, SHA-256) : au relevé, si un Document actif du User a déjà le même hash, la pièce est ignorée (`skippedDuplicates`). Le toast peut proposer **Voir l’existant** (`skippedDuplicateDocumentId`). Couvre renvois / autre `gmailMessageId`. Pas de file « quasi-similaire » : le doute hors empreinte exacte reste hors scope (#163).

## Décision (amendement 2026-11-27)

Portées OAuth : `gmail.readonly` **et** `gmail.compose`. Endpoint `POST /boites/:id/brouillons` : ownership Boîte + Documents, octets lus via MinIO côté API, MIME RFC 2822, `drafts.create`. Plafonds : 10 Documents, 20 Mo au total. Pas de SMTP Ordo, pas d’envoi direct (#169).
