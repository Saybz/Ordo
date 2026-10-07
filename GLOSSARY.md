# Ordo

Assistant administratif personnel : une bibliothèque de fichiers qui range les documents, signale ce qui compte, et aide à agir.

## Language

**Document**:
Ce que l'utilisateur dépose et consulte dans Ordo : un élément de la bibliothèque (métadonnées + contenu).
_Avoid_: File (terme produit), Fichier (dans l'UI et le glossaire)

**Folder**:
Conteneur créé par l'utilisateur pour ranger des Documents. Les Folders forment un arbre (un Folder peut avoir un Folder parent). Un Document peut appartenir à plusieurs Folders. Lister un Folder ne montre que les Documents liés directement à ce Folder (pas le sous-arbre). Supprimer un Folder cascade sur ses sous-Folders ; les Documents qui n'appartenaient qu'à ce sous-arbre partent en Corbeille.
_Avoid_: Favoris, À vérifier, Démarche (ce ne sont pas des Folders ; pas d'entité Démarche en MVP)

**Corbeille**:
État transitoire d'un Document soft-supprimé avant destruction définitive des octets (rétention 30 jours). Permet de récupérer après une suppression de Folder (ou une suppression directe). L'écran Corbeille n'est pas dans le MVP UI ; la règle existe côté API dès qu'on implémente la suppression.
_Avoid_: suppression immédiate sans filet

**Favori**:
Marque posée par l'utilisateur sur un Document. Ce n'est pas un Folder.
_Avoid_: dossier Favoris, collection Favoris

**À vérifier**:
Ensemble des Documents qui ont au moins une Alerte ouverte. Vue filtrée, pas un Folder. Sur l'accueil, le même ensemble apparaît en résumé sous « À votre attention ».
_Avoid_: statut de lecture, pastille « À vérifier » sur une ligne récente

**Alerte**:
Signal lié à un Document et à une page (ou emplacement source), qui demande une attention de l'utilisateur. Tant qu'elle est ouverte, le Document apparaît dans « À vérifier ». Elle se ferme par dismiss manuel ou devient caduque si le Document est retraité.
_Avoid_: notification générique, warning UI sans source

**Isolation**:
Chaque User ne voit et ne modifie que ses propres Documents, Folders et Alertes. Pas de partage en MVP.
_Avoid_: workspace partagé, organisation multi-utilisateur

**Statut de lecture**:
État du Document après traitement : `en analyse`, `prêt`, ou `illisible`. « Prêt » n'a pas de pastille dans l'UI.
_Avoid_: À vérifier (ce n'est pas un statut de lecture)

**User**:
Personne propriétaire de ses Documents et Folders. S'authentifie avec email et mot de passe. A un `displayName` à l'inscription. L'inscription est ouverte (self-register) ; la vérification d'email n'est pas requise en MVP.
_Avoid_: Compte Particulier, Client, Account

