# Composants UI — inventaire (depuis maquettes)

Référence visuelle : screenshots dans `screens/` + liens dans `figma.md`. Pas de valeurs hex ici tant que l’export variables n’est pas intégré.

## Shell

- **Top Bar** : logo Ordo + pastille marque · champ « Demander à Ordo… » (question → `/demander`, masqué sous `md`) · bouton **Importer** (upload) · `displayName` + avatar = menu du compte (Se déconnecter) · mobile : ☰ à gauche du logo ouvre le **tiroir**
- **Bandeau** (`ToastProvider`, hors maquette) : message court en bas d’écran, 6 s, action optionnelle (« Annuler » après suppression, « Ouvrir » après restauration) ; au-dessus des onglets en mobile
- **Sidebar** : Accueil · Mes documents · Non lus (compteur) · À vérifier (compteur) · Favoris · (plus tard) Démarches · Corbeille en bas — rail d’icônes en tablette. Mobile : les quatre premiers en onglets ; Favoris dans le tiroir. Récents hors menu (`/recents`, lien « Voir tout » de l’accueil).
- **Bottom Nav** (mobile, hors maquette) : 4 écrans quotidiens en onglets, badge sur À vérifier — barre flottante (marges 12 px, 384 px max centrée, `rounded-3xl`, ombre, fond légèrement translucide), onglet actif en pastille teintée et icône pleine, libellé court « Documents » — voir `responsive.md`
- **Tiroir** (mobile, hors maquette) : la Sidebar complète avec libellés (même composant `SidebarNav`), depuis la gauche ; Corbeille en bas, Démarches plus tard
- **Item sidebar** : icône + label · actif (fond teinté) · badge numérique · hover + menu `…` sur items démarches

## Accueil

- Titre « Bonjour, {displayName} »
- Colonne **À votre attention** : cartes **Finding** (icône sévérité, titre alerte, titre document, « Source : page N ») + lien Voir tout
- Colonne **Récemment ajoutés** : **fichier récent** (icône, nom, pastille statut si En analyse / Illisible, date relative) — pas de pastille « Prêt »

## Bibliothèque

- Titre Mes documents · bouton secondaire « Créer un dossier » (#21)
- Recherche : sur « Mes documents », dès 2 caractères, l'API cherche dans toute la bibliothèque (texte lu compris) ; lignes habituelles avec l'emplacement en sous-titre, puis « Page N « extrait » » sous la ligne (`SearchExcerpts`) ; les autres barres restent des filtres locaux. Filtres Statut / Type de la maquette : pas encore livrés
- Fil d’Ariane Folder · tableau Nom / Statut / Taille / Modifié / Actions
- Ligne **document** ou Folder · menu flottant **⋮** en bout de ligne : document → Déplacer vers… / Copier vers… / Supprimer (confirmation, puis bandeau Annuler) ; Folder → Déplacer vers… / Supprimer (confirmation par le nom ; sélecteur de chemin « Impôts / 2026 », racine en premier)
- Mes documents = racine seulement (Documents sans Folder) · en-tête dossier : **Importer** (range dans ce dossier uniquement)

## Détail

- Fil d’Ariane + titre · **Ajouter aux favoris** · **Supprimer** (retour à l’emplacement du Document) · panneau Informations : bouton **Relire** si statut Illisible (relance la lecture côté API)

## Corbeille (#24, hors maquette)

- Titre + rappel « 30 jours puis destruction définitive »
- Ligne : icône, titre, « Dans {Folder d’origine | Mes documents} », délai avant destruction, bouton **Restaurer** (icône seule en mobile)
- Vide : « La Corbeille est vide. » · pas de destruction manuelle depuis le web
- Aperçu document (pagination) — MVP : lien téléchargement / ouverture URL signée si pas de viewer PDF
- Panneaux IA / métadonnées enrichies : hors MVP → zone simples métadonnées API (`DocumentSummary`) ou placeholder discret

## États

Chaque écran a une variante **Loading** (skeletons beige). Prévoir aussi empty / error côté code (`20-frontend`).
