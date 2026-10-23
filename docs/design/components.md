# Composants UI — inventaire (depuis maquettes)

Référence visuelle : screenshots dans `screens/` + liens dans `figma.md`. Pas de valeurs hex ici tant que l’export variables n’est pas intégré.

## Shell

- **Top Bar** : logo Ordo + pastille marque · champ « Demander à Ordo… » dès `md` (question → `/demander`) · bouton **Importer** (upload) · mobile : ☰ + titre de page + Importer ; Demander = bouton central de la bottom nav
- **Bottom Nav (mobile)** : Accueil · Documents · **Demander** (bulle OrdoMark qui dépasse de l’îlot, sans texte ; ouvre `MobileAskDock` avec scrim léger tap-to-dismiss ; historique au-dessus, « Effacer l’historique » à droite de « Récent » ; sur `/demander`, bulle brand active — clic = focus le champ de la page, pas disabled) · Non lus · À vérifier
- **Bandeau** (`ToastProvider`, hors maquette) : message court en bas d’écran, 6 s, entrée / sortie depuis le bas (~220 / 180 ms), action optionnelle (« Annuler » après suppression, « Ouvrir » après restauration) ; au-dessus des onglets en mobile
- **Motion (hors maquette)** : shell `(app)` persistant · `PageEnter` (~320 ms) · listes stagger / sortie · `EmptyState` · toasts · `ContentReveal` (skeleton → contenu) · fiche `ordo-fiche-enter` · menus/modales 200–220 ms · pastilles `ordo-badge-swap` · `prefers-reduced-motion` coupe ces animations
- **Sidebar** : Accueil · Mes documents · Non lus (compteur) · À vérifier (compteur d’Alertes) · Favoris · **Boîte mail** · section **Démarches** (en cours, date la plus proche d’abord, point rouge / orange) · lien « Toutes les démarches » · pied : **identité discrète** (petit avatar + nom tertiary, non cliquable) puis Corbeille + Se déconnecter — rail d’icônes en tablette (icône Flag + point agrégé). Mobile : les quatre premiers en onglets ; le reste dans le tiroir. Récents hors menu (`/recents`, lien « Voir tout » de l’accueil).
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
- Recherche : sur « Mes documents », dès 2 caractères, l'API cherche dans toute la bibliothèque (texte lu compris) ; si aucun mot ne correspond, « Aucun mot en commun… Documents les plus proches. » ; lignes habituelles avec l'emplacement en sous-titre, puis « Page N « extrait » » sous la ligne (`SearchExcerpts`) : « Page N » ouvre la fiche à cette page, l'extrait reste du texte ; les autres barres restent des filtres locaux. Filtres Statut / Type de la maquette : pas encore livrés
- Fil d’Ariane Folder · tableau Nom / Statut / Taille / Modifié / Actions
- Ligne **document** ou Folder · menu flottant **⋮** en bout de ligne : document → Déplacer vers… / Copier vers… / Supprimer (confirmation, puis bandeau Annuler) ; Folder → Déplacer vers… / Supprimer (confirmation par le nom ; sélecteur de chemin « Impôts / 2026 », racine en premier)
- Mes documents = racine seulement (Documents sans Folder) · en-tête dossier : **Importer** (range dans ce dossier uniquement)
- **Loading bibliothèque** : barre de recherche + actions stables (Créer un dossier, Importer) restent des vrais contrôles, sans skeleton ni anim ; seul le fil/titre (dossier) et la liste passent en `ordo-skeleton-bone`. Actions dépendantes des données (Décrire N, Renommer…) apparaissent au ready.

## Détail

- Une colonne (`max-w-3xl`). En défilant, une barre reste collée en haut du contenu : fil d’Ariane « ← Documents », titre sur une ligne, trois boutons icône. Le nom du fichier, « PDF » ou « Image », et le statut défilent avec la page (« Prêt » en texte ; pastille seulement pour En analyse et Illisible).
- Trois boutons icône, 40 px, libellé au survol et pour le lecteur d’écran : favori, télécharger, supprimer. **Relire** seulement si le statut est Illisible, sous la barre, pas dedans.
- S’il y a des Alertes ouvertes, une ligne au-dessus des feuilles : pastille Urgente ou À noter, puis le message. Celle de la page la plus visible passe devant. Elle défile, elle n’est pas dans la barre.
- **En bref** (Notice) : dès `xl`, colonne fixe à droite du papier. En tête, le libellé « En bref » et le type. Le texte est un résumé en deux phrases. Les faits suivent : la valeur et « Page N » mènent à la page, **Ignorer** est en bout de ligne. En bas, **Décrire à nouveau** remplace la Notice (les faits ignorés peuvent revenir ; les Alertes ne changent pas) ; la colonne reste lisible pendant l'attente. Elle reste visible en défilant. Sous `xl`, la même carte passe au-dessus des pages. Absente sans Notice. Bouton **Décrire** si le Document est prêt et sans Notice ; il s’arrête au bout d’un moment si rien n’arrive. Sur Mes documents : **Décrire N documents** à côté de Créer un dossier, seulement s’il reste des prêts sans Notice. Le libellé reste « Description en cours… » tant que ce nombre baisse ; s’il ne baisse plus, le bouton revient et dit combien n’ont pas pu être décrits.
- **Feuilles** : les pages d’un PDF se suivent, petit écart, chacune légendée « Page N » dès qu’il y en a plusieurs. Seules les pages proches de l’écran sont dessinées ; les autres gardent leur hauteur. Une image reste une seule feuille. Toucher une page ouvre la vue lecture. Une Alerte ouvre `?page=` et amène cette page en haut de la pile, sans la séparer des autres. Chargement : `DocumentSheetSkeleton` (bones, pas de pulse blanc). Erreur : message + Réessayer, au même endroit.
- **Loading fiche** : `DocumentDetailSkeleton` (pas de `PageLoader`). Comparaison : `ComparisonSkeleton`.
- **Pages** : barre fixe en bas de l’écran, au-dessus des onglets mobiles, « 2 / 7 », précédent / suivant. Même taille que dans la vue lecture : 24 px en mobile, 28 px dès la tablette. Elle suit la page la plus visible et sert à sauter. Masquée s’il n’y a qu’une page. Flèches clavier quand la pile a le focus. Un texte hors écran annonce le changement de page.
- **Vue lecture** : la page touchée se soulève (environ 240 ms, retour plus court) et s’arrête un peu plus large que sur la fiche, avec une marge. Puis la pile entière est là, jusqu’en bas de l’écran. La fiche derrière est floue, sous un voile chaud. La barre du haut a un fond plein (fermer, titre, page, Agrandir / Réduire). « 2 / 7 » flotte en bas, plus petit que sur la fiche, par-dessus les pages. Cliquer le voile, en dehors du papier, quitte la vue, comme Fermer ou Échap. Le texte déjà dans le PDF se sélectionne et se copie ; un scan sans texte dans le fichier reste une image. Ce n’est pas le plein écran du navigateur. Pincer, ou Agrandir / Réduire, pour zoomer. Si les animations sont réduites, le voile apparaît sans déplacement.

## Rangement proposé (#74, hors maquette)

- Import de la barre du haut, vers la racine : fenêtre « Ranger ce document » dès la fin de l’envoi. Elle attend la lecture (« Ordo lit le document… », « Vous pouvez fermer : la proposition restera sur le document. »). Au bout d’une minute encore en analyse : « La lecture prend plus de temps. La proposition apparaîtra sur le document. » et **Fermer**. Puis le type et la première phrase de la Notice, « Ranger dans Impôts / 2026 ? ». Si une partie du chemin n’existe pas : « Impôts existe déjà. 2026 sera créé. », « Ce dossier sera créé. » ou « Ces dossiers seront créés. » **Ranger**, **Choisir un autre dossier…**, **Laisser dans Mes documents** (écarte pour de bon). Fermer, Échap ou le fond laisse le Document à la racine et garde la proposition. Après **Ranger**, bandeau « Rangé dans Impôts / 2026 » avec **Ouvrir**. **Choisir un autre dossier…** reste dans la même fenêtre : **Vers**, **Nouveau dossier**, **Ranger ici** (« Le document sera rangé uniquement ici. »). L’import depuis un dossier ne l’ouvre pas : le Document est déjà rangé.
- Fiche, sous la ligne fichier : même question, même phrase sur les dossiers à créer, **Ranger** (bandeau « Rangé dans… »), **Choisir un autre dossier…**, **Laisser dans Mes documents**.
- Depuis la fiche, choisir un autre dossier ouvre le sélecteur de « Déplacer vers… », avec **Nouveau dossier** (nom + parent). Ranger ailleurs retire la proposition.
- Pastille « À ranger » à côté de « Nouveau », dans les listes et les récents. Pas un statut de lecture.
- Accueil : bloc « À ranger » (trois lignes, titre et chemin) seulement s’il y en a, lien **Voir tout** vers `/a-ranger`. Pas d’entrée de menu.
- `/a-ranger` : le sous-titre est le chemin proposé. Vide : « Rien à ranger. »
- Mes documents : **Proposer un dossier** (ou « pour N documents ») seulement s’il reste des prêts à la racine, avec Notice, sans proposition. Une proposition écartée n’y revient pas. Pendant l’attente : « Proposition en cours… ». Si le nombre ne baisse plus : « Ordo n’a pas pu proposer de dossier… ».

## Comparaison (#64, hors maquette)

- Depuis la fiche, **Comparer avec…** seulement si le Document est prêt et a une Notice.
- Fenêtre : recherche par titre. Proposés : les autres Documents prêts qui ont une Notice. **Annuler**, × ou le fond ferme sans comparer.
- Vue à part. Le Document de départ est le premier : à gauche dès `lg`, en haut en dessous. Chaque Document a **Aperçu** et son type. Un titre trop long est coupé pour que le bouton reste dans l'écran.
- Ordinateur : tableau, noms collés au défilement. Libellé, valeur, **Page N**. Tablette et téléphone : une carte par écart, titre du Document sur la valeur.
- Un côté vide est un tiret. **Page N** et **Aperçu** ouvrent la lecture par-dessus. Fermer ramène à la liste. Pas la fiche.
- « Comparaison en cours… » · « Aucun écart cité » · « Ordo n'a pas pu comparer ces documents. » et Relancer. Rien n'est gardé.

## Demander à Ordo (#44 / #92, hors maquette)

- Colonne centrée (`max-w-3xl`) : titre · **champ sur la page** (`AskForm`, aussi en mobile ; celui de la Top Bar est masqué sur `/demander`). Même chrome pill brand que le dock / la top bar (loupe ou marque à gauche, pas de CTA flèche violet). Questions récentes au focus (navigateur seulement, « Effacer l'historique » à droite de « Récent »)
- **Contexte de page** : depuis une fiche Document (top bar / dock), la question emporte `doc=` ; bandeau discret « vous pouvez dire ce document »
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
- Pas de panneau « analyse à venir » sur la fiche. Les métadonnées affichées sont celles de la ligne sous le titre.

## Démarches (#67, hors maquette)

- Section sidebar / tiroir : en cours seulement, point rouge si date dépassée (`--status-error`), orange à ≤ 7 jours (`--status-warning-accent`), libellé au survol et pour le lecteur d’écran. Pas de compteur. **+** à côté du titre (survol en ordinateur, toujours visible dans le tiroir) → `/demarches?nouvelle=1` (liste + dialogue Créer). Lien « Toutes les démarches ».
- Page `/demarches` : bouton **Nouvelle démarche** (même dialogue) ; query `nouvelle=1` ouvre le dialogue puis nettoie l’URL.
- Rail tablette : une icône Flag vers `/demarches`, même point agrégé.
- `/demarches` : en cours puis terminées ; ligne = nom + « Date limite dans N jours » / « dépassée… » / « Sans date limite ».
- Page Démarche : fil « ← Démarches », nom + point, date relative, **Terminer** / **Rouvrir**, menu ⋮ (Renommer, Date limite…, Supprimer avec confirmation : aucun Document n’est touché). Alertes ouvertes en cartes Finding. Documents en lignes habituelles (Emplacement en sous-titre), **Ajouter des documents** (recherche par titre, déjà présents signalés), ⋮ **Retirer de la démarche** sans confirmation.
- Fiche Document : **Ajouter à une Démarche…** — fenêtre avec les en cours (déjà liées cochées), champ **Nouvelle démarche**, bandeau après ajout avec lien vers la Démarche.
- Rien sur l’accueil. Onglets mobiles inchangés.

## Boîte mail (#79–#80, hors maquette)

- Entrée sidebar / tiroir **Boîte mail** → `/boite`. Titre « Boîte mail ». Texte : lecture des pièces jointes, rien n’est envoyé, la boîte n’est pas modifiée.
- Pas activée sur le serveur : « La connexion Gmail n’est pas activée sur ce serveur. »
- Sinon **Connecter Gmail** (le navigateur part chez Google) ou l’adresse, **Relever les pièces jointes**, et **Déconnecter**. Toast après relevé (N documents / aucun nouveau). Les Documents relevés ont les pastilles **Nouveau** et **Mail** ; ils apparaissent dans Non lus. Retour annulé, expiré ou raté : une phrase, pas le détail Google. Jamais le jeton.

## États

Chaque écran a une variante **Loading** (skeletons beige avec reflet gauche → droite en boucle, `ordo-skeleton-bone` ; listes = `DocumentsTableSkeleton` / `FindingListSkeleton` / `SimpleListSkeleton` ; démarches = `DemarchesListSkeleton` / `DemarcheDetailSkeleton` ; boîte = `BoiteSkeleton` ; fiche = `DocumentDetailSkeleton` ; aperçu = `DocumentSheetSkeleton` ; comparaison = `ComparisonSkeleton`). Prévoir aussi empty / error côté code (`20-frontend`). Le `PageLoader` (marque) reste pour Suspense / auth, pas pour les listes ni les fiches.
