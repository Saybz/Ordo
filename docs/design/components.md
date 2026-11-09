# Composants UI — inventaire (depuis maquettes)

Référence visuelle : screenshots dans `screens/` + liens dans `figma.md`. Pas de valeurs hex ici tant que l’export variables n’est pas intégré.

## Shell

- **Top Bar** : logo Ordo + pastille marque · champ « Demander à Ordo… » dès `md` (hors `/demander` → panneau inline ; sur `/demander` → query URL) · bouton **Importer** (upload) · mobile : ☰ + titre de page + Importer ; Demander = bouton central de la bottom nav
- **Bottom Nav (mobile)** : Accueil · Documents · **Demander** (bulle OrdoMark qui dépasse de l’îlot, sans texte ; ouvre `MobileAskDock` avec scrim léger tap-to-dismiss ; soumettre → panneau inline sur place ; historique au-dessus ; sur `/demander`, bulle brand active — clic = focus le champ de la page, pas disabled) · Non lus · À vérifier
- **Bandeau** (`ToastProvider`, hors maquette) : message court, 6 s, action optionnelle (« Annuler » après mise en Corbeille d’un Document, « Ouvrir » après restauration / rangement). **Quand** : import / scan (succès ou échec) · relevé Boîte (succès ou échec) · ranger (succès + Ouvrir, ou échec) · déplacer / copier un Document · déplacer un Dossier · suppression Document (Corbeille + Annuler), Dossier, Démarche · échec de confirmation d’une Action proposée (Demander). Pas de toast sur renommage ni sur retrait d’un doc d’une démarche. **Mobile** : haut, glisse depuis / vers le haut (~280 / 220 ms, Web Animations API). **Desktop (`md+`)** : bas, depuis / vers le bas. `prefers-reduced-motion` : apparition nette sans mouvement.
- **Motion (hors maquette)** : shell `(app)` persistant · `PageEnter` (~320 ms) · listes stagger / sortie · `EmptyState` · toasts · `ContentReveal` (skeleton → contenu) · fiche `ordo-fiche-enter` · menus/modales 200–220 ms · `FolderPicker` slide avant/arrière ~200 ms (WAAPI, entrée seule) · pastilles `ordo-badge-swap` · `prefers-reduced-motion` coupe ces animations
- **Sidebar** : Accueil · Mes documents · Non lus (compteur) · À vérifier (compteur d’Alertes) · Favoris · **Boîte mail** · section **Démarches** (en cours, date la plus proche d’abord, point rouge / orange ; **seule la liste** scroll si trop d’entrées — titre, « Toutes les démarches », Corbeille restent fixes) · pied : identité discrète, Corbeille + Se déconnecter — rail d’icônes en tablette (icône Flag + point agrégé). Mobile : les quatre premiers en onglets ; le reste dans le tiroir. Récents hors menu (`/recents`, lien « Voir tout » de l’accueil).
- **Bottom Nav** (mobile, hors maquette) : 4 écrans quotidiens en onglets, badge sur À vérifier — barre flottante (marges 12 px, 384 px max centrée, `rounded-3xl`, ombre, fond légèrement translucide), onglet actif en pastille teintée et icône pleine, libellé court « Documents » — voir `responsive.md`
- **Tiroir** (mobile, hors maquette) : en-tête compte (avatar + nom, un cran plus présent) · même `SidebarNav` avec libellés, sans les entrées `tab` (déjà en bottom nav) ; Favoris, Boîte, Démarches, Corbeille, déconnexion
- **Item sidebar** : icône + label · actif (fond teinté) · badge numérique

## Accueil

- Titre « Bonjour, {displayName} » + **ligne de situation** (données déjà chargées) : décompte urgentes / à noter / à ranger, ou « Rien d’urgent. Votre bibliothèque est à jour. »
- Colonne **À votre attention** d’abord (avant « À ranger ») : trois cartes max, urgentes en tête. La **première** est mise en avant (`featured` : texte un cran plus grand, CTA **Ouvrir la page**). Sous le titre, le décompte. Vide : « Tout est sous contrôle. » (EmptyState). Lien Voir tout → `/a-verifier`.
- Colonne **Récemment ajoutés** : trois lignes max (liste légère, hover fond subtle) ; vide → message + CTA Mes documents. Voir tout → `/recents`. Pastilles En analyse / Illisible / À ranger / Nouveau — pas de pastille « Prêt ».
- **À ranger** : sous Attention (même colonne), seulement s’il y en a — liste bordée sans fond blanc, hover subtle, trois lignes, Voir tout → `/a-ranger`.
- **À vérifier** (page dédiée) : même carte Finding. Vide → Accueil. Dès qu’il y a les deux groupes, ils sont côte à côte à partir de `lg`. En mobile, lien « Voir les N à noter ».
- **EmptyState** : message + CTA optionnel (lien ou bouton). Corbeille vide → Mes documents ; Démarches vide → Nouvelle démarche.

## Bibliothèque

- Titre Mes documents · **Décrire N documents** (prêts sans Notice) · **Proposer un dossier** (prêts à la racine, avec Notice, sans proposition) · bouton secondaire « Créer un dossier » (#21)
- Recherche : sur « Mes documents », dès 2 caractères, l'API cherche dans toute la bibliothèque (texte lu compris) ; si aucun mot ne correspond, « Aucun mot en commun… Documents les plus proches. » ; lignes habituelles avec l'emplacement en sous-titre, puis « Page N « extrait » » sous la ligne (`SearchExcerpts`) : « Page N » ouvre la fiche à cette page, l'extrait reste du texte ; les autres barres restent des filtres locaux.
- **Filtres légers** (Mes documents + dossier) : chips exclusives **À ranger** · **PDF** · **Image** (re-clic = tout) ; tri **Plus récents** (défaut) / **Nom A → Z**. Bascule **Liste / Grille** à droite de **Créer un dossier** (mobile et desktop), partagée d’un dossier à l’autre et mémorisée (`ordo.library.layout`). **Mobile / tablette** : un bouton icône à droite de la recherche ouvre filtres + tri (pastille si actif) — une rangée de moins. Dès `lg` : recherche raccourcie (~20 rem) et chips en ligne. Avec un filtre document, les dossiers disparaissent de la liste. Pas de multi-filtres ni de dates.
- Fil d’Ariane Folder · **Liste** : tableau Nom / Statut / Taille / Modifié / Actions · **Grille** minimaliste (3→9 colonnes) : grosse icône Folder brand sans carte ; Document = feuille avec **aperçu JPEG** (`GET /documents/:id/apercu`, généré à la lecture côté API, lazy `img`, cache navigateur) ; nom centré dessous ; **⋯** compact au coin haut-droit (invisible = pas de capture de clic ; tactile : toujours visible)
- Ligne ou tuile **document** / Folder · **toute la carte** ouvre le dossier / document (lien étiré) ; le **⋮** et les extraits de recherche restent cliquables à part. Menu **⋮** Document **liste** (triage) : Renommer / Déplacer / Copier / Supprimer. **Fiche** (atelier) : + Démarche / Comparer / favori / télécharger. Folder → Renommer / Déplacer / Supprimer. Fiche : crayon collé au titre dès `md`.
- Mes documents = racine seulement (Documents sans Folder) · en-tête dossier : **Importer** (range dans ce dossier uniquement)
- **Loading bibliothèque** : barre de recherche + actions stables (Créer un dossier, Importer) restent des vrais contrôles, sans skeleton ni anim ; seul le fil/titre (dossier) et la liste passent en `ordo-skeleton-bone`. Actions dépendantes des données (Décrire N, Renommer…) apparaissent au ready.

## Détail

- Une colonne (`max-w-3xl`). En défilant, une barre reste collée en haut du contenu : fil d’Ariane **Documents / Folder…** (même pattern que la fiche Folder ; chaque segment mène au dossier ou à la racine), **titre truncaté** + crayon rename (ne passe pas sous les actions). Si le titre diffère du fichier d’import : **nom de fichier** en `text-xs` tertiary sous le titre. Sinon la méta garde le filename. « PDF » / « Image » et le statut défilent avec la page (« Prêt » en texte ; pastille seulement pour En analyse et Illisible).
- Après Notice : si le titre ressemble encore au fichier d’import (hash, UUID, égal à `originalFilename`), l’API applique le `titre | …` proposé par le modèle (hors entité Notice). Un titre déjà humain n’est pas écrasé.
- **Entretien du fichier** : dès `md`, trois boutons icône (favori, télécharger, supprimer, 40 px). **Mobile** : un seul **⋮** (mêmes actions) pour ne pas écraser le titre. **Relire** seulement si Illisible, sous la barre.
- **Ordre mobile** : méta → rangement compact (si proposition) → **En bref replié** → pages. Le **⋮** (même composant que les listes) : Renommer, Déplacer, Copier, Démarche, Comparer, favori, télécharger, supprimer ; crayon masqué sous `md`. Dès `md` : crayon + chips métier. Dès `xl`, En bref en colonne.
- S’il y a des Alertes ouvertes, une ligne au-dessus des feuilles : pastille Urgente ou À noter, puis le message. Celle de la page la plus visible passe devant. Elle défile, elle n’est pas dans la barre.
- **En bref** (Notice) : dès `xl`, colonne fixe à droite du papier. En tête, le libellé « En bref » et le type. Le texte est un résumé en deux phrases. Les faits suivent : la valeur et « Page N » mènent à la page, **Ignorer** est en bout de ligne. En bas, **Décrire à nouveau** remplace la Notice (les faits ignorés peuvent revenir ; les Alertes ne changent pas) ; la colonne reste lisible pendant l'attente. Elle reste visible en défilant. Sous `xl`, la même carte passe au-dessus des pages. **En analyse** : même colonne / même chrome, pastille En analyse, `OrdoLoader` + « Ordo lit ce document » + texte rassurant (lecture continue si on quitte) ; pas de CTA Décrire. **Sans Notice** (Document prêt) : même colonne / même chrome, texte rassurant (« Ordo peut résumer… Rien n’est modifié… ») + bouton **Décrire** (OrdoMark) ; pendant l’attente « Description en cours… », puis la Notice remplace le prompt. Sur Mes documents : **Décrire N documents** à côté de Créer un dossier, seulement s’il reste des prêts sans Notice. Le libellé reste « Description en cours… » tant que ce nombre baisse ; s’il ne baisse plus, le bouton revient et dit combien n’ont pas pu être décrits.
- **Feuilles** : les pages d’un PDF se suivent, petit écart, chacune légendée « Page N » dès qu’il y en a plusieurs. Seules les pages proches de l’écran sont dessinées ; les autres gardent leur hauteur. Une image reste une seule feuille. Toucher une page ouvre la vue lecture. Une Alerte ouvre `?page=` et amène cette page en haut de la pile, sans la séparer des autres. Chargement : `DocumentSheetSkeleton` (bones, pas de pulse blanc). Erreur : message + Réessayer, au même endroit.
- **Loading fiche** : `DocumentDetailSkeleton` (pas de `PageLoader`). Comparaison : `ComparisonSkeleton`.
- **Pages** : barre fixe en bas de l’écran, au-dessus des onglets mobiles, « 2 / 7 », précédent / suivant. Même taille que dans la vue lecture : 24 px en mobile, 28 px dès la tablette. Elle suit la page la plus visible et sert à sauter. Masquée s’il n’y a qu’une page. Flèches clavier quand la pile a le focus. Un texte hors écran annonce le changement de page.
- **Vue lecture** : la page touchée se soulève (environ 240 ms, retour plus court) et s’arrête un peu plus large que sur la fiche, avec une marge. Puis la pile entière est là, jusqu’en bas de l’écran. La fiche derrière est floue, sous un voile chaud. La barre du haut a un fond plein (fermer, titre, page, Agrandir / Réduire). « 2 / 7 » flotte en bas, plus petit que sur la fiche, par-dessus les pages. Cliquer le voile, en dehors du papier, quitte la vue, comme Fermer ou Échap. Le texte déjà dans le PDF se sélectionne et se copie ; un scan sans texte dans le fichier reste une image. Ce n’est pas le plein écran du navigateur. Pincer, ou Agrandir / Réduire, pour zoomer. Si les animations sont réduites, le voile apparaît sans déplacement.

## Rangement proposé (#74, hors maquette)

- Import de la barre du haut, vers la racine : fenêtre « Ranger ce document » dès la fin de l’envoi. **Attente** (centrée) : `OrdoLoader` · titre « Ordo lit ce document » · sous-titre « pour proposer un dossier » · nom du fichier en tertiary · « Vous pouvez fermer : la proposition restera sur le document. » · **Fermer**. Au bout d’une minute encore en attente : marque figée (opacity basse) · « La lecture prend plus de temps » · « La proposition apparaîtra sur le document quand elle sera prête. » · **Fermer**. Fermer / × / scrim pendant l’attente → bandeau `« {titre} » ajouté dans Mes documents` + **Ouvrir** (pas de second bandeau si on a déjà « Rangé dans… »). Le poll continue tant que le Document est `en_analyse`, ou `prêt` sans proposition (jusqu’au timeout). Puis le type et la première phrase de la Notice, « Ranger dans Impôts / 2026 ? ». Si une partie du chemin n’existe pas : « Impôts existe déjà. 2026 sera créé. », « Ce dossier sera créé. » ou « Ces dossiers seront créés. » **Ranger**, **Choisir un autre dossier…**, **Laisser dans Mes documents** (écarte pour de bon). Fermer, Échap ou le fond laisse le Document à la racine et garde la proposition. Après **Ranger**, bandeau « Rangé dans Impôts / 2026 » avec **Ouvrir**. **Choisir un autre dossier…** reste dans la même fenêtre via `FolderPicker` : recherche (nom / chemin), fil d’Ariane, enfants du niveau affiché (tap = entrer ; destination = niveau courant), **Nouveau dossier ici**, CTA **Ranger ici**. Même navigateur pour Déplacer / Copier Document et Déplacer Folder (bloqués = soi + descendants). L’import depuis un dossier ne l’ouvre pas : le Document est déjà rangé.
- Fiche, sous la ligne fichier : bandeau compact **`w-fit`** (pas pleine largeur desktop) — question + hint, **Ranger** à côté, liens **Autre dossier…** / **Laisser ici**.
- Depuis la fiche, choisir un autre dossier ouvre le même `FolderPicker` (« Déplacer » / **Ranger ici**). Ranger ailleurs retire la proposition.
- Fiche à la racine **sans** proposition ouverte : bouton métier **Ranger dans un dossier…** (même sélecteur) — pour le bilan « Sans proposition » après Proposer un dossier.
- Pastille « À ranger » à côté de « Nouveau », dans les listes et les récents. Pas un statut de lecture.
- Accueil : bloc « À ranger » (trois lignes, titre et chemin) seulement s’il y en a, lien **Voir tout** vers `/a-ranger`. Pas d’entrée de menu.
- `/a-ranger` : le sous-titre est le chemin proposé. Vide : « Rien à ranger. »
- Mes documents : **Proposer un dossier** (ou « pour N documents ») seulement s’il reste des prêts à la racine, avec Notice, sans proposition. Une proposition écartée n’y revient pas. Pendant l’attente : « Proposition en cours… ». À la fin (tout traité ou nombre figé ~30 s) : fenêtre de **bilan** — rappel que rien n’est déplacé sans acceptation ; liste **Proposés** (titre → chemin, lien fiche) + CTA **Voir À ranger** ; liste **Sans proposition** avec **Ouvrir** par document (bouton principal si un seul échec). Après au moins une proposition, le filtre **À ranger** s’active pour faire apparaître les pastilles.

## Comparaison (#64, hors maquette)

- Depuis la fiche, **Comparer avec…** seulement si le Document est prêt et a une Notice.
- Fenêtre : recherche par titre. Proposés : les autres Documents prêts qui ont une Notice. **Annuler**, × ou le fond ferme sans comparer.
- Vue à part. Le Document de départ est le premier : à gauche dès `lg`, en haut en dessous. Chaque Document a **Aperçu** et son type. Un titre trop long est coupé pour que le bouton reste dans l'écran.
- Ordinateur : tableau, noms collés au défilement. Libellé, valeur, **Page N**. Tablette et téléphone : une carte par écart, titre du Document sur la valeur.
- Un côté vide est un tiret. **Page N** et **Aperçu** ouvrent la lecture par-dessus. Fermer ramène à la liste. Pas la fiche.
- « Comparaison en cours… » · « Aucun écart cité » · « Ordo n'a pas pu comparer ces documents. » et Relancer. Rien n'est gardé.
- **À comparer** (propositions, hors maquette) : l’API rapproche deux Documents prêts avec Notice du **même type**, proches dans le temps et le contexte (titre, résumé, émetteur, boost Démarche). Pas d’appel modèle. Accueil : jusqu’à deux cartes après « À ranger ». Fiche Démarche : paires dont au moins un Document est lié. Carte AI : raison · deux titres · **Comparer** (lien lecture ponctuelle) · **Écarter** (Redis, ~90 j). Le web n’infère pas.

## Demander à Ordo (#44 / #92, hors maquette)

- Colonne centrée (`max-w-3xl`) : titre · **champ sur la page** (`AskForm`, aussi en mobile ; celui de la Top Bar est masqué sur `/demander`). Même chrome pill brand que le dock / la top bar (loupe ou marque à gauche, pas de CTA flèche violet). Questions récentes au focus (navigateur seulement, « Effacer l'historique » à droite de « Récent »)
- **Panneau inline** (`AskInlineDock`, hors `/demander`) : depuis top bar ou dock mobile. **Mobile** : feuille basse (pleine largeur, poignée, coins hauts, max ~90 dvh, safe-area). **Desktop (`md+`)** : carte centrée (max-w-xl, ~80 vh). Échap / scrim / × ferme ; un lien vers une fiche ou Mes documents ferme puis navigue (le panneau ne reste pas collé). `/demander` reste la page dédiée (exemples, entrée hors contexte).
- **Contexte de page** : depuis une fiche Document, toute question « réponse » est bornée à ce Document (extraits longs) ; bandeau « vous pouvez dire ce document »
- **Carte Réponse** (fond `--ai-subtle`, ✦ « Réponse ») : trois phrases au plus ; chaque `[n]` devient une pastille cliquable qui descend jusqu’au passage et le met en avant (`:target`) ; pied « Rédigée à partir de vos documents. Vérifiez la page citée. » ; modèle indisponible → encadré pointillé, les passages restent affichés
- **Carte Action proposée** (même fond AI) : résumé en une phrase · si plusieurs documents → liste à choisir · **Comparer** / **Créer la démarche** + **Annuler** · pied « Rien n’est modifié tant que vous n’avez pas confirmé » · après confirm → navigation (comparaison ou fiche démarche) + toast
- **Carte À préciser** : message clair (pas d’effet de bord) quand le contexte ou la cible manque
- Catalogue MVP : `comparer`, `creer_demarche` (`POST /ask/actions/propose` + `confirm`, token Redis one-shot)
- **Documents trouvés · N** : seulement les passages que le modèle a retenus (`Extraits :`) ; une carte par Document (icône, titre, chemin du Folder ou « Mes documents », chevron) : le titre ouvre la première page citée, « Page N » et l'extrait ouvrent la page de ce passage ; dans la carte, chaque passage = pastille du même numéro + « Page N » + extrait sur deux lignes, mots trouvés en gras, commencé peu avant le premier mot trouvé. Si aucun mot ne correspond, l'extrait est le début de la page, sans gras
- Vide : « Je n’ai rien trouvé… » + conseil + lien « Chercher « … » dans Mes documents » (`/documents?q=`) · Inactif : exemples (question, comparer, démarche) · Chargement : squelettes · Erreur : message + Réessayer

## Corbeille (#24, hors maquette)

- Titre + rappel « 30 jours puis destruction définitive »
- Ligne : icône, titre, « Dans {Folder d’origine | Mes documents} », délai avant destruction, bouton **Restaurer** (icône seule en mobile)
- Vide : « La Corbeille est vide. » · pas de destruction manuelle depuis le web
- Les métadonnées affichées sont celles de la ligne sous le titre. L’appel à **Décrire** vit dans la colonne En bref (prompt), pas dans un panneau d’actions assistant hors MVP.

## Démarches (#67, hors maquette)

- Section sidebar / tiroir : en cours seulement, point rouge si date dépassée (`--status-error`), orange à ≤ 7 jours (`--status-warning-accent`), libellé au survol et pour le lecteur d’écran. Pas de compteur. **+** à côté du titre (survol en ordinateur, toujours visible dans le tiroir) → `/demarches?nouvelle=1` (liste + dialogue Créer). Lien « Toutes les démarches ».
- Page `/demarches` : bouton **Nouvelle démarche** (même dialogue) ; query `nouvelle=1` ouvre le dialogue puis nettoie l’URL.
- Rail tablette : une icône Flag vers `/demarches`, même point agrégé.
- `/demarches` : bascule **En cours / Terminées** (compteurs ; badge rouge si échéances dépassées) ; liste groupée `max-w-3xl`. Mobile : nom + docs · échéance empilés. `md+` : colonnes légères (nom | docs | échéance alignée à droite) + point + ⋮. Bord gauche teinté si échéance sensible.
- Page Démarche : fil « ← Démarches », nom + point, date relative, **Terminer** / **Rouvrir**, menu ⋮ (Renommer, Date limite…, Supprimer avec confirmation : aucun Document n’est touché). Alertes ouvertes en cartes Finding. Bloc **À comparer** (propositions filtrées sur la Démarche) s’il y en a. Documents en lignes habituelles (Emplacement en sous-titre), **Ajouter des documents** (recherche, cases à cocher, validation groupée ; déjà présents signalés), ⋮ **Retirer de la démarche** sans confirmation.
- Fiche Document : **Ajouter à une Démarche…** — fenêtre avec les en cours (déjà liées cochées), champ **Nouvelle démarche**, bandeau après ajout avec lien vers la Démarche.
- Rien sur l’accueil. Onglets mobiles inchangés.

## Boîte mail (#79–#80, hors maquette)

- Entrée sidebar / tiroir **Boîte mail** → `/boite`. Titre aligné à gauche (`max-w-2xl`). Phrase : PDF/images → Documents ; chaque adresse a un dossier cible (ou racine).
- Pas activée : « La connexion Gmail n’est pas activée sur ce serveur. »
- Grille de cartes + carte **pointillée** « Connecter Gmail » / « Ajouter une adresse » (OAuth ; même adresse = maj du jeton, nouvelle = nouvelle Boîte).
- Carte Boîte : adresse, pastille Connectée, meta relevé · sélecteur **Ranger dans** (Mes documents / Folders) · **Relever** · récents (3) · **Déconnecter**. Toast après relevé. Jamais le jeton.
- API : `GET /boites` → `{ disponible, boites[] }` ; `PATCH /boites/:id` `{ folderId }` ; `POST /boites/:id/relever` ; `DELETE /boites/:id`.

## États

Chaque écran a une variante **Loading** (skeletons beige avec reflet gauche → droite en boucle, `ordo-skeleton-bone` ; listes = `DocumentsTableSkeleton` / `FindingListSkeleton` / `SimpleListSkeleton` ; démarches = `DemarchesListSkeleton` / `DemarcheDetailSkeleton` ; boîte = `BoiteSkeleton` ; fiche = `DocumentDetailSkeleton` ; aperçu = `DocumentSheetSkeleton` ; comparaison = `ComparisonSkeleton`). Prévoir aussi empty / error côté code (`20-frontend`). Le `PageLoader` (marque) reste pour Suspense / auth, pas pour les listes ni les fiches.
