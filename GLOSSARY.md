# Ordo

Assistant administratif personnel : une bibliothèque de fichiers qui range les documents, signale ce qui compte, et aide à agir.

## Language

**Document**:
Ce que l'utilisateur dépose et consulte dans Ordo : un élément de la bibliothèque (métadonnées + contenu). La fiche montre le fichier : les pages d'un PDF se suivent, une image telle quelle. Toucher une page ouvre une vue lecture (zoom, défilement). Une Alerte amène la page citée.
_Avoid_: File (terme produit), Fichier (dans l'UI et le glossaire)

**Folder**:
Conteneur créé par l'utilisateur pour ranger des Documents. Les Folders forment un arbre (un Folder peut avoir un Folder parent). Lister un Folder ne montre que les Documents rangés directement dedans (pas le sous-arbre). Supprimer un Folder cascade sur ses sous-Folders ; tous les Documents de ce sous-arbre partent en Corbeille.
_Avoid_: Favoris, À vérifier, Non lus, Récents, Démarche (ce ne sont pas des Folders)

**Emplacement**:
Endroit unique où un Document est rangé : la racine de la bibliothèque (« Mes documents ») ou un seul Folder. Déplacer un Document change son Emplacement ; il quitte l'ancien. Importer depuis un Folder range le Document dans ce Folder uniquement. Favoris, À vérifier, Non lus et Récents montrent des Documents quel que soit leur Emplacement.
_Avoid_: lien, attacher, « dans plusieurs dossiers »

**Rangement proposé**:
Folder qu'Ordo suggère pour un Document importé dans « Mes documents », une fois lu et décrit par une Notice. Il vise un Folder existant ou un chemin nouveau (« Impôts / 2026 »), signalé comme nouveau. Il n'est jamais appliqué sans l'utilisateur : accepter crée les Folders manquants puis déplace le Document ; écarter, ou choisir soi-même un autre Emplacement, le retire pour de bon. Un Document importé dans un Folder, illisible ou sans Notice n'en reçoit pas. Une Copie ne le reprend pas.
_Avoid_: classement automatique, rangement automatique, tri

**Action proposée**:
Intention d'agir depuis « Demander à Ordo » (comparer deux Documents, créer une Démarche, …), tirée d'un catalogue fermé. Ordo résume l'action, résout les Documents via le contexte de page et la recherche, et n'exécute qu'après confirmation explicite. Ce n'est pas une réponse citée, ni un agent libre.
_Avoid_: outil automatique, agent, commande

**Copie**:
Nouveau Document créé à partir d'un autre, avec son propre contenu et son propre Emplacement. Il garde le titre, le Statut de lecture et la Notice, mais ni le Favori, ni les Alertes, ni les Démarches, ni l'ouverture : la Copie est Non lue. Modifier ou supprimer l'un ne touche pas l'autre. C'est la seule façon d'avoir « le même papier » dans deux Folders.
_Avoid_: raccourci, alias, lien

**Corbeille**:
État transitoire d'un Document soft-supprimé avant destruction définitive des octets (rétention 30 jours). On y arrive par une suppression directe ou par la suppression d'un Folder. Restaurer remet le Document à son Emplacement, avec son Favori et ses Alertes ; si son Folder a été supprimé entre-temps, il revient à la racine. Un Folder supprimé, lui, ne se restaure pas. La destruction définitive n'est jamais déclenchée par l'utilisateur.
_Avoid_: suppression immédiate sans filet

**Favori**:
Marque posée par l'utilisateur sur un Document. Ce n'est pas un Folder.
_Avoid_: dossier Favoris, collection Favoris

**Non lu**:
Document dont la fiche n'a pas encore été ouverte. La vue « Non lus » les rassemble, quel que soit leur Emplacement. La pastille « Nouveau » le signale dans les listes. Ouvrir la fiche retire le Document de la vue. Distinct du Statut de lecture.
_Avoid_: pastille « Prêt », « non lu » comme statut de lecture

**Récents**:
Vue de tous les Documents, du plus récent au plus ancien, tous Emplacements confondus. On y arrive par « Voir tout » sur le bloc « Récemment ajoutés » de l'accueil. Pas une entrée de navigation.
_Avoid_: dossier Récents, entrée de menu

**Demander à Ordo**:
Question posée depuis la barre du haut, le dock mobile ou la page `/demander`. L'API classe d'abord : réponse citée, ou Action proposée (catalogue fermé). Pour une question, elle cherche des extraits par les mots (puis par le sens), et un modèle rédige une réponse qui cite le Document et la page. Pour une action, elle propose un résumé et n'exécute qu'après confirmation. Le contexte de page (fiche Document) permet de résoudre « ce document ». Ce n'est pas un jugement juridique.
_Avoid_: Recherche (liste de Documents), « cette clause est illégale », agent libre

**Recherche**:
Depuis « Mes documents », trouve les Documents actifs du User, tous Emplacements confondus, par leur titre, leur nom de fichier ou le texte lu. Elle ignore les accents. Si aucun mot ne correspond, elle montre les Documents les plus proches par le sens, sans réponse rédigée. Chaque page trouvée est citée avec son numéro et un court extrait ; le texte complet reste dans l'API. Les Documents en Corbeille n'en font pas partie. Les autres barres (Folder, Favoris, Non lus) restent des filtres de la liste affichée.
_Avoid_: « Demander à Ordo » (réponse rédigée par le modèle)

**À vérifier**:
Ensemble des Documents qui ont au moins une Alerte ouverte. Vue filtrée, pas un Folder. Sur l'accueil, le même ensemble apparaît en résumé sous « À votre attention ».
_Avoid_: statut de lecture, pastille « À vérifier » sur une ligne récente

**Notice**:
Description courte d'un Document prêt : un type, un résumé en deux phrases qui dit de quoi parle le papier, et quelques faits chacun lié à une page. Un fait ignoré disparaît jusqu'à une nouvelle description, qui peut le reposer. Elle décrit le papier ; une Alerte reste le geste à faire, et un Document illisible n'en a pas.
_Avoid_: Analyse, En analyse

**Comparaison**:
Lecture de deux à quatre Documents prêts qui ont une Notice : les écarts concrets alignés, chaque côté cité par sa page. L'utilisateur peut ajouter un **focus** court (objectif libre) pour orienter quels écarts prioriser ; ce n'est pas une question Demander. Au-delà de quatre, la lecture et le modèle se dégradent. Elle se consulte puis se quitte, sans être rangée et sans poser d'Alerte. Les propositions « À comparer » restent des paires.

**Possible doublon**:
Suspicion déterministe après Notice : un autre Document du User semble être le **même papier** (même type, même émetteur, même date/période **et** même montant). Distinct de « À comparer » (qui cherche des écarts utiles) et de l’empreinte SHA-256 (octets identiques). Affiché sur la fiche avec lien vers l’autre Document ; l’utilisateur écarte (« ce n’est pas un doublon ») ou met celui‑ci à la Corbeille. Deux factures du même émetteur avec dates ou montants différents ne sont pas un doublon.
_Avoid_: Recherche, Demander à Ordo, page Outils

**Démarche**:
Objectif nommé que l'utilisateur mène (« Déclarer les impôts 2026 »). Elle rassemble des Documents sans les déplacer ; un Document peut être dans plusieurs. Elle peut avoir une date limite, posée par l'utilisateur. Elle est en cours ou terminée ; seul l'utilisateur la termine ou la rouvre. Elle montre les Alertes ouvertes de ses Documents sans en posséder. La supprimer ne touche aucun Document.
_Avoid_: Folder, dossier, Emplacement, tâche, projet

**Étape** (d'une Démarche):
Geste court dans la file d'une Démarche (libellé + fait / à faire). Au plus sept par Démarche. La **prochaine action** affichée (accueil, liste) est la première Étape non cochée — elle n'est pas un champ à part. Ordo ne les invente pas.
_Avoid_: todo, checklist libre, sous-tâche, date par étape

**Alerte**:
Signal lié à un Document et à une page, posé à la lecture ou à la main. Priorité `urgente` quand la page donne une date limite ou une somme encore due, `a_noter` quand elle demande un geste précis sans montant ni date. Une clause générale n'est pas une Alerte. Tant qu'elle est ouverte, le Document apparaît dans « À vérifier ». L'accueil montre d'abord les urgentes, de la date limite la plus proche à la plus lointaine. Elle se ferme par dismiss manuel. Une nouvelle lecture du Document remplace ses Alertes ouvertes quand le modèle a répondu clairement. Elle ne dit pas qu'une clause est illégale.
_Avoid_: notification générique, warning UI sans source, score de priorité

**Boîte**:
Connexion OAuth à une messagerie Gmail d'un User (`gmail.readonly` + `gmail.compose`). Plusieurs par User (une ligne par adresse). Le jeton de rafraîchissement est chiffré dans l'API ; le web voit l'adresse, le Folder cible (ou racine), et l'activité de relevé — jamais le jeton. Déconnecter efface la Boîte et le jeton ; les Documents déjà importés restent. Un relevé manuel dépose les pièces jointes acceptées (PDF, PNG, JPEG, WebP, 20 Mo) comme Documents Non lus, pastille « Mail », dans le Folder lié ou à la racine — sauf si l’empreinte fichier (SHA-256) correspond déjà à un Document actif du User (skip + toast avec **Voir l’existant** si tout a été ignoré). Les images inline / Content-ID, trop petites (&lt; 40 Ko) ou au nom marketing (logo, banner…) sont ignorées ; les PDF ne sont pas filtrés ainsi. Ordo peut **créer un brouillon** Gmail (Documents en PJ) ; l’utilisateur envoie dans Gmail — Ordo n’appelle pas l’envoi. Les messages déjà relevés sont mémorisés par identifiant Gmail pour **User + adresse** (la mémoire survit au disconnect / reconnect de la même adresse).
_Avoid_: mot de passe mail, IMAP, SMTP Ordo, envoi automatique, libellé « Ordo »

**Scanner**:
Option d’**Importer** (à côté de **Fichier**) : une ou plusieurs photos, chacune recadrée à la main (plein écran, gestes verrouillés), option de rendu **Document** (contraste / luminosité légers côté canvas), assemblées en un seul PDF puis déposées comme un Document (`source: manuel`), Non lu, à la racine ou dans le Folder courant. Ce n'est pas une entité distincte ; la PWA installable facilite l'accès caméra. Pas de détection automatique des bords ni d’enhance type CamScanner.
_Avoid_: Outils PDF, source `scan`, CamScanner, bouton Scanner séparé de Importer

**Outil**:
Geste sur un Document (ou un fichier choisi) qui produit un **nouveau Document** dans la bibliothèque, sans Démarche ni Notice en entrée. L’original n’est jamais écrasé. Le résultat est Non lu et suit le pipeline de lecture comme un import. En v1 : Signer un PDF, Compresser un PDF. Pas de LLM.
_Avoid_: tampon, certificat, signature électronique qualifiée, eIDAS, fusion/split

**Signature**:
Tracé ou image PNG enregistrée par l’utilisateur, réutilisable pour tamponner un PDF via l’Outil Signer. Distincte d’un Document : elle n’apparaît pas dans la bibliothèque, n’a ni Notice ni Alerte. Stockée côté API (PNG transparent) ; le web ne reçoit qu’une URL signée courte à la demande.
_Avoid_: Document, tampon, certificat, signature électronique qualifiée

**Isolation**:
Chaque User ne voit et ne modifie que ses propres Documents, Folders, Démarches, Alertes, Notices et Signatures. Pas de partage en MVP.
_Avoid_: workspace partagé, organisation multi-utilisateur

**Statut de lecture**:
État du Document après traitement : `en analyse`, `prêt`, ou `illisible`. « Prêt » n'a pas de pastille dans l'UI. « Nouveau » n'est pas un statut de lecture : c'est le Non lu.
_Avoid_: À vérifier, Non lu

**User**:
Personne propriétaire de ses Documents, Folders et Démarches. S'authentifie avec email et mot de passe (ou entrée démo 1 clic). A un `displayName` et un `role` (`perso` | `demo`). En production l'inscription est fermée : deux comptes figés (perso + démo seedée, reset quotidien). Le compte `demo` n'importe pas et n'utilise pas la Boîte.
_Avoid_: Compte Particulier, Client, Account
