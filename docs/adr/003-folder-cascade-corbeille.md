# ADR 003 — Cascade Folder et Corbeille 30 jours

> Partiellement remplacé par l'[ADR 004](./004-document-emplacement-unique.md) : un Document n'a plus qu'un Emplacement, donc tout le sous-arbre part en Corbeille.
>
> Depuis [#24](https://github.com/Saybz/Ordo/issues/24), l'écran Corbeille existe : suppression directe d'un Document, liste, restauration. Seuls les Documents se restaurent ; les Folders supprimés sont perdus et leurs Documents reviennent à la racine.

Les Folders forment un arbre et un Document peut appartenir à plusieurs Folders. Supprimer un Folder cascade sur son sous-arbre. Les Documents qui n'appartenaient qu'à ce sous-arbre ne sont pas détruits tout de suite : soft-delete en Corbeille pendant 30 jours, puis destruction des octets (job d’ops). Le User peut aussi **vider** sa Corbeille tout de suite (`POST /corbeille/vider`) : confirmation UI, irréversible. Détacher seulement (sans supprimer) ou hard-delete à la suppression initiale ont été écartés : le premier surprend si l'utilisateur croit vider un dossier « avec son contenu » ; le second est trop risqué sans étape Corbeille.
