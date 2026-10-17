# ADR 006 — Une Boîte Gmail se lit, elle ne s'écrit pas

Un User peut connecter une boîte Gmail pour que les pièces jointes deviennent des Documents. L'accès est OAuth, portée `gmail.readonly`, sans mot de passe et sans SDK : l'API parle à Google par HTTP. Le jeton de rafraîchissement est chiffré (AES-256-GCM) avec une clé qui reste dans l'environnement de l'API. Le web ne reçoit que l'adresse. Déconnecter efface la ligne.

Écrire un libellé « Ordo » dans Gmail a été écarté : cela demande de modifier la boîte. Les messages déjà relevés seront mémorisés par leur identifiant Gmail, dans Ordo. Sans client Google ou sans clé de chiffrement, la connexion reste indisponible. Une application Google de test fait expirer le jeton au bout de sept jours : il faudra reconnecter.
