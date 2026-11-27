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

- **Navigation** : ordinateur = barre latérale avec libellés (`Sidebar`) ; tablette = rail d’icônes (libellé en `title` et `sr-only`) ; mobile = quatre onglets + **Demander** au centre (OrdoMark seul, légèrement surélevé, sans libellé ni pastille — action, pas un 5ᵉ onglet). Demander ouvre une barre au-dessus des onglets (glisse depuis le bas). Favoris est dans le menu, pas dans les onglets. Les entrées viennent d’une seule liste (`nav-items.ts`). Un dossier ou un détail Document garde « Mes documents » actif — **sauf** `?from=/non-lus` ou `?from=/a-verifier` : alors cette entrée reste allumée (file de triage). Le fil d’Ariane garde toujours Documents + dossiers parents. Récents n’est pas une entrée : on y arrive par « Voir tout » sur l’accueil.
- **Tiroir mobile** : ☰ ouvre le menu secondaire — en-tête = avatar + nom ; Favoris + **Boîte mail** ; section Démarches ; pied = Corbeille + Se déconnecter. Pas de doublon des quatre onglets (Accueil, Documents, Non lus, À vérifier).
- **Barre du haut mobile** : ☰ + **titre de page** (Accueil, Non lus, À vérifier, etc. via `mobileShellTitle`) + Importer — pas d’avatar, pas de Demander (bouton central des onglets). Pas de libellé « Ordo » sous `md` (marque dès `md`). Fiches Document / Folder / Démarche : pas de titre shell (l’en-tête de page reste).
- **Marges de page** : `px-4` mobile, `px-6` tablette, `px-10` ordinateur ; `pb-28` en mobile pour ne pas passer sous les onglets. Fiche Document en triage Non lus : dock au-dessus des onglets + marge bas supplémentaire ; barre de pages remontée (portail `body`, comme le dock) ; toast forcé en haut (évite le chevauchement dock) et borné en largeur sur petits écrans.
- **Titres de page** : listes — titre dans la top bar en mobile, `h1` dès `md` (`text-3xl`) ; Accueil garde « Bonjour, … » dans la page.

## Bibliothèque (tableau Documents / Folders)

- **Ordinateur** : Nom, Statut, Taille, Modifié, ⋮.
- **Tablette** : sans Taille.
- **Mobile** : carte — icône, titre, ligne « statut · date », ⋮ ; pas d’en-têtes ni de nom de fichier.
- **Sélection multiple** : dock portail au-dessus des onglets (comme Non lus) ; toast forcé en haut.
- **Partager (PWA)** : visible seulement si `navigator.canShare({ files })` (typiquement iOS / Android). Le web fetch le fichier via le proxy session puis ouvre la feuille système ; pas d’URL publique.

## Actions

- Les actions secondaires d’un en-tête (Renommer, Déplacer, Supprimer) passent dans un menu ⋮ (`RowMenu`) sous `md`.
- Cibles tactiles : 40 px minimum en mobile (`h-10 w-10`), 32 px dès `md`.
- Les fenêtres (`Modal`) font `min(100% - 2rem, 28rem)` de large, `max-h` viewport − 2 rem, corps défilable : rien à adapter. Le sélecteur de dossier (`FolderPicker`) fixe la liste à `min(40vh, 16rem)` (hauteur stable vide ↔ plein) ; slide avant/arrière ~200 ms via Web Animations API (`prefers-reduced-motion` : coupe).

## Grands écrans (ultrawide)

Le shell (fond, sidebar, top bar) reste plein écran. La **zone utile** est plafonnée et **alignée à gauche** — pas de full-bleed des listes, pas d’îlot centré.

Constantes : `apps/web/lib/page-measure.ts`.

| Variante  | Classe Tailwind     | Usage                                                              |
| --------- | ------------------- | ------------------------------------------------------------------ |
| `list`    | `max-w-6xl` (~1152) | Listes peu de colonnes : Démarches, fiche Démarche, Corbeille      |
| `library` | `max-w-7xl` (~1280) | Bibliothèque dense + Accueil 2 col. : Documents, Folders, Favoris… |
| `read`    | `max-w-3xl` (~768)  | Lecture Document, Demander                                         |
| `narrow`  | `max-w-2xl` (~672)  | Findings seuls, Boîte                                              |

Sur 34″, la marge à droite du contenu est **normale**. Éviter d’étirer une ligne Nom → Échéance sur toute la largeur.

## Vérification (définition de « terminé »)

Chaque écran touché est vérifié à **375**, **768** et **1280 px** (et un coup d’œil ≥ **1920** si la page a un `pageMeasure`) : pas de défilement horizontal, rien de caché sans alternative (menu, `aria-label`). Captures dans la PR. Références : `screens/responsive/`.
