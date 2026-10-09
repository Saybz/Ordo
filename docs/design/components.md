# Composants UI — inventaire (depuis maquettes)

Référence visuelle : screenshots dans `screens/` + liens dans `figma.md`. Pas de valeurs hex ici tant que l’export variables n’est pas intégré.

## Shell

- **Top Bar** : logo Ordo + pastille marque · champ « Demander à Ordo… » (hors MVP fonctionnel) · bouton **Importer** (upload) · `displayName` + avatar
- **Sidebar** : Accueil · Mes documents · Favoris · À vérifier (badge compteur) · (plus tard) Démarches · Corbeille en bas
- **Item sidebar** : icône + label · actif (fond teinté) · badge numérique · hover + menu `…` sur items démarches

## Accueil

- Titre « Bonjour, {displayName} »
- Colonne **À votre attention** : cartes **Finding** (icône sévérité, titre alerte, titre document, « Source : page N ») + lien Voir tout
- Colonne **Récemment ajoutés** : **fichier récent** (icône, nom, pastille statut si En analyse / Illisible, date relative) — pas de pastille « Prêt »

## Bibliothèque

- Titre Mes documents · bouton secondaire « Créer un dossier » (hors tranche #17 lecture seule — masquer ou désactiver)
- Recherche locale + filtres Statut / Type (filtres API limités en MVP : statut lecture + favori / à vérifier)
- Fil d’Ariane Folder · tableau Nom / Statut / Type / Taille / Date / Actions
- Ligne **document** ou Folder

## Détail

- Fil d’Ariane + titre · **Ajouter aux favoris**
- Aperçu document (pagination) — MVP : lien téléchargement / ouverture URL signée si pas de viewer PDF
- Panneaux IA / métadonnées enrichies : hors MVP → zone simples métadonnées API (`DocumentSummary`) ou placeholder discret

## États

Chaque écran a une variante **Loading** (skeletons beige). Prévoir aussi empty / error côté code (`20-frontend`).
