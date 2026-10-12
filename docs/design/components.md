# Composants UI — inventaire (depuis maquettes)

Référence visuelle : screenshots dans `screens/` + liens dans `figma.md`. Pas de valeurs hex ici tant que l’export variables n’est pas intégré.

## Shell

- **Top Bar** : logo Ordo + pastille marque · champ « Demander à Ordo… » (question → `/demander`, masqué sous `md`) · bouton **Importer** (upload) · `displayName` + avatar = menu du compte (Se déconnecter) · mobile : ☰ à gauche du logo ouvre le **tiroir**
- **Bandeau** (`ToastProvider`, hors maquette) : message court en bas d’écran, 6 s, action optionnelle (« Annuler » après suppression, « Ouvrir » après restauration) ; au-dessus des onglets en mobile
- **Sidebar** : Accueil · Mes documents · Non lus (compteur de Documents) · À vérifier (compteur d’Alertes ouvertes, pas de Documents) · Favoris · (plus tard) Démarches · Corbeille en bas — rail d’icônes en tablette. Mobile : les quatre premiers en onglets ; Favoris dans le tiroir. Récents hors menu (`/recents`, lien « Voir tout » de l’accueil).
- **Bottom Nav** (mobile, hors maquette) : 4 écrans quotidiens en onglets, badge sur À vérifier — barre flottante (marges 12 px, 384 px max centrée, `rounded-3xl`, ombre, fond légèrement translucide), onglet actif en pastille teintée et icône pleine, libellé court « Documents » — voir `responsive.md`
- **Tiroir** (mobile, hors maquette) : la Sidebar complète avec libellés (même composant `SidebarNav`), depuis la gauche ; Corbeille en bas, Démarches plus tard
- **Item sidebar** : icône + label · actif (fond teinté) · badge numérique · hover + menu `…` sur items démarches

## Accueil

- Titre « Bonjour, {displayName} »
- Colonne **À votre attention** : trois cartes **Finding** au plus, pour laisser « Récemment ajoutés » visible. Cette colonne reste collée en haut à partir de `lg`. Sous le titre, le décompte (« 2 urgentes · 1 à noter · les 3 premières sont ici »). Carte : pastille Urgente ou À noter, phrase, puis « Document · Page N », lien Voir tout
- **À vérifier** : même carte. Dès qu’il y a les deux groupes, ils sont côte à côte à partir de `lg` (« À noter » collé en haut). En mobile, lien « Voir les N à noter ». Pas de seconde liste de titres.
- Colonne **Récemment ajoutés** : **fichier récent** (icône, nom, pastille statut si En analyse / Illisible, date relative) — pas de pastille « Prêt »

## Bibliothèque

- Titre Mes documents · bouton secondaire « Créer un dossier » (#21)
- Recherche : sur « Mes documents », dès 2 caractères, l'API cherche dans toute la bibliothèque (texte lu compris) ; si aucun mot ne correspond, « Aucun mot en commun… Documents les plus proches. » ; lignes habituelles avec l'emplacement en sous-titre, puis « Page N « extrait » » sous la ligne (`SearchExcerpts`) ; les autres barres restent des filtres locaux. Filtres Statut / Type de la maquette : pas encore livrés
- Fil d’Ariane Folder · tableau Nom / Statut / Taille / Modifié / Actions
- Ligne **document** ou Folder · menu flottant **⋮** en bout de ligne : document → Déplacer vers… / Copier vers… / Supprimer (confirmation, puis bandeau Annuler) ; Folder → Déplacer vers… / Supprimer (confirmation par le nom ; sélecteur de chemin « Impôts / 2026 », racine en premier)
- Mes documents = racine seulement (Documents sans Folder) · en-tête dossier : **Importer** (range dans ce dossier uniquement)

## Détail

- Fil d’Ariane + titre · **Ajouter aux favoris** · **Supprimer** (retour à l’emplacement du Document) · panneau Informations : bouton **Relire** si statut Illisible (relance la lecture côté API)

## Demander à Ordo (#44, hors maquette)

- Colonne centrée (`max-w-3xl`) : titre · **champ sur la page** (`AskForm`, aussi en mobile ; celui de la Top Bar est masqué sur `/demander`). Les deux champs proposent les questions récentes au focus (navigateur seulement, « Effacer l'historique »)
- **Carte Réponse** (fond `--ai-subtle`, ✦ « Réponse ») : trois phrases au plus ; chaque `[n]` devient une pastille cliquable qui descend jusqu’au passage et le met en avant (`:target`) ; pied « Rédigée à partir de vos documents. Vérifiez la page citée. » ; modèle indisponible → encadré pointillé, les passages restent affichés
- **Documents trouvés · N** : seulement les passages que le modèle a retenus (`Extraits :`) ; une carte par Document (icône, titre, chemin du Folder ou « Mes documents », chevron ; toute la carte ouvre la fiche) ; dans la carte, chaque passage = pastille du même numéro + « Page N » + extrait sur deux lignes, mots trouvés en gras, commencé peu avant le premier mot trouvé. Si aucun mot ne correspond, l'extrait est le début de la page, sans gras
- Vide : « Je n’ai rien trouvé… » + conseil + lien « Chercher « … » dans Mes documents » (`/documents?q=`) · Inactif : exemples de questions · Chargement : squelettes · Erreur : message + Réessayer

## Corbeille (#24, hors maquette)

- Titre + rappel « 30 jours puis destruction définitive »
- Ligne : icône, titre, « Dans {Folder d’origine | Mes documents} », délai avant destruction, bouton **Restaurer** (icône seule en mobile)
- Vide : « La Corbeille est vide. » · pas de destruction manuelle depuis le web
- Aperçu document (pagination) — MVP : lien téléchargement / ouverture URL signée si pas de viewer PDF
- Panneaux IA / métadonnées enrichies : hors MVP → zone simples métadonnées API (`DocumentSummary`) ou placeholder discret

## États

Chaque écran a une variante **Loading** (skeletons beige). Prévoir aussi empty / error côté code (`20-frontend`).
