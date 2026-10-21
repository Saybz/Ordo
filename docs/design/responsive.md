# Responsive — convention

Les maquettes Figma ne couvrent que l’ordinateur. Mobile et tablette sont composés ici avec les mêmes tokens et composants, sans nouvelle palette. Chaque écran livré (ou retouché) respecte cette page.

## Seuils

Seuils Tailwind par défaut, rien de personnalisé :

| Cible      | Largeur       | Préfixe |
| ---------- | ------------- | ------- |
| Mobile     | < 768 px      | (aucun) |
| Tablette   | 768 – 1023 px | `md:`   |
| Ordinateur | ≥ 1024 px     | `lg:`   |

Écrire le style mobile d’abord, puis surcharger avec `md:` et `lg:`.

## Cadre de l’app

- **Navigation** : ordinateur = barre latérale avec libellés (`Sidebar`) ; tablette = rail d’icônes (libellé en `title` et `sr-only`) ; mobile = quatre onglets en bas (`BottomNav` : Accueil, Documents, Non lus, À vérifier). Favoris est dans le menu, pas dans les onglets. Les entrées viennent d’une seule liste (`nav-items.ts`). Un dossier ou un détail Document garde « Mes documents » actif. Récents n’est pas une entrée : on y arrive par « Voir tout » sur l’accueil.
- **Tiroir mobile** : ☰ à gauche du logo ouvre la barre latérale complète (`SidebarNav`, libellés visibles) — Favoris avec les vues, section Démarches, Corbeille en bas.
- **Barre du haut mobile** : ☰, logo, Importer en icône (`aria-label`) qui ouvre un menu **Scanner** | **Fichier**, avatar = menu du compte (Se déconnecter). « Demander à Ordo » est masqué sous `md`. Scanner ouvre `/scanner` (session photo → PDF) ; Fichier ouvre le sélecteur de fichiers de l’appareil.
- **Marges de page** : `px-4` mobile, `px-6` tablette, `px-10` ordinateur ; `pb-28` en mobile pour ne pas passer sous les onglets.
- **Titres de page** : `text-2xl` mobile, `text-3xl` dès `md`.

## Bibliothèque (tableau Documents / Folders)

- **Ordinateur** : Nom, Statut, Taille, Modifié, ⋮.
- **Tablette** : sans Taille.
- **Mobile** : carte — icône, titre, ligne « statut · date », ⋮ ; pas d’en-têtes ni de nom de fichier.

## Actions

- Les actions secondaires d’un en-tête (Renommer, Déplacer, Supprimer) passent dans un menu ⋮ (`RowMenu`) sous `md`.
- Cibles tactiles : 40 px minimum en mobile (`h-10 w-10`), 32 px dès `md`.
- Les fenêtres (`Modal`) font `min(100% - 2rem, 28rem)` de large : rien à adapter.

## Vérification (définition de « terminé »)

Chaque écran touché est vérifié à **375**, **768** et **1280 px** : pas de défilement horizontal, rien de caché sans alternative (menu, `aria-label`). Captures dans la PR. Références : `screens/responsive/`.
