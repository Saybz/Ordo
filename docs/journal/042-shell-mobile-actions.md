# Tranche 042 — Shell mobile : alléger la top bar, recentrer les actions

> **Métadonnées**  
> **Date** — 2026-10-22  
> **Branche** — travail en cours (chrome mobile)  
> **Issues** — suite de [#29](https://github.com/Saybz/Ordo/issues/29) (responsive) · polish hors ticket dédié  
> **Références** — [`docs/design/responsive.md`](../design/responsive.md) · [`docs/design/components.md`](../design/components.md) · tranches [013](./013-responsive-shell.md) · [020](./020-demander-ordo.md) · [034](./034-demarche-nav.md) · [039](./039-boite-connexion.md)

## En une phrase

Sur mobile, la barre du haut ne porte plus qu’ouvrir le menu et importer ; **Demander** devient l’action centrale des onglets, et le compte (avatar, Boîte, Corbeille, déconnexion) vit dans le tiroir.

## Contexte

Après le responsive (013), **Demander à Ordo**, les Démarches, la **Boîte** Gmail et le **Scanner**, la barre du haut mobile accumulait des boutons d’action : menu, champ ou pastille Demander, Importer (puis menu Fichier / Scanner), avatar / déconnexion. Chaque feature avait trouvé une place « en haut à droite », comme sur le desktop. Sur un téléphone, le résultat était une rangée saturée : pouce sollicité en haut, hiérarchie floue entre naviguer, questionner Ordo, et gérer le compte.

Le problème n’était pas un composant cassé : c’était un **modèle mental** — traiter la top bar comme un tiroir à CTA. Or Ordo n’est pas un chatbot générique : Demander est l’assistant de la bibliothèque, Importer dépose des Documents, le compte et la Boîte sont du secondaire. Il fallait répartir ces rôles sur le chrome déjà en place (onglets, tiroir, sidebar) plutôt qu’empiler encore.

## Livré

### Top bar mobile

- Uniquement **☰** (tiroir) et **Importer** (Fichier / Scanner).
- Plus d’avatar, plus de Demander dans la barre.
- Dès `md`, le champ « Demander à Ordo… » reste dans la top bar (usage clavier / largeur).

### Demander = action centrale des onglets

- Bulle **OrdoMark** au centre de la bottom nav (dépasse de l’îlot, sans libellé) : ce n’est **pas** un 5ᵉ onglet, c’est l’action.
- Ouverture → `MobileAskDock` : barre pill au-dessus des onglets (glisse depuis le bas), loupe + champ + fermer, historique au-dessus du champ, contour brand.
- Ouvert : fond brand, traits blancs, rotation continue du signe (accélération au clic puis croisière ; fermeture = léger tour inverse).
- Sur `/demander`, la bulle est inactive (la page porte déjà le champ).

### Compte et secondaires dans le tiroir / la sidebar

- En-tête : **avatar + nom** (plus d’avatar isolé en top bar).
- Après Favoris : **Boîte mail**.
- Pied : **Corbeille** + **Se déconnecter**.
- Même logique sur la sidebar ordinateur / rail tablette : le compte n’est plus un bouton décoratif en haut à droite.

### Docs

- `responsive.md` et `components.md` alignés sur ce chrome (top bar, bottom nav, tiroir).

## Décisions produit / UX

### 1. Une top bar = peu d’actions, toujours les mêmes

**Décision** — Sur mobile, la barre du haut ne porte que ce qui ouvre le reste (menu) et ce qui **ajoute** un Document (Importer).  
**Écarté** — Garder Demander et l’avatar « parce que c’était là sur desktop ».  
**Pourquoi** — Sur petit écran, chaque icône en haut coûte de la lisibilité et du pouce. Importer reste en haut : geste d’entrée dans la bibliothèque, distinct de la navigation quotidienne.

### 2. Demander n’est pas un FAB flottant

**Décision** — Pastille centrale **dans** la barre d’onglets, pas un bouton qui flotte au-dessus du contenu.  
**Écarté** — FAB libre (recouvre listes / aperçus, double avec les onglets, « app chat »).  
**Pourquoi** — Ordo est une bibliothèque. Demander doit être aussi accessible que Accueil ou Documents, sans inventer une couche flottante. La bulle qui dépasse de l’îlot signale l’action sans sortir du système d’onglets.

### 3. Demander n’est pas un onglet de destination

**Décision** — Clic → dock de saisie (puis `/demander` à la soumission), pas une route sélectionnée comme « Non lus ».  
**Écarté** — 5ᵉ onglet « Demander » toujours actif / highlight de navigation.  
**Pourquoi** — Demander est une **question**, pas une vue permanente. Le dock au-dessus des onglets garde le contexte de la page ; l’historique s’ouvre vers le haut dans la page.

### 4. Le compte vit avec le menu, pas avec les CTA

**Décision** — Avatar, Boîte, Corbeille, déconnexion dans le tiroir (et la sidebar).  
**Écarté** — Avatar en top bar qui ne servait qu’à déconnecter ; Boîte seulement « quelque part » dans la liste sans regroupement compte.  
**Pourquoi** — Fréquence basse, risque de confusion avec Importer / Demander. Le tiroir est le bon endroit pour l’identité et les réglages de boîte.

### 5. Une seule liste d’entrées, plusieurs surfaces

**Décision** — Continuer à dériver onglets, tiroir et sidebar de `nav-items.ts` ; Demander reste hors de cette liste (composant dédié au centre).  
**Pourquoi** — Évite que Favoris / Boîte / Corbeille divergent selon la largeur ; Demander a un comportement d’action, pas d’`href` d’onglet.

## Choix d’implémentation (résumé)

- `MobileAskDock` : overlay fixe au-dessus de la nav, pas un morphing fragile de la top bar (essais précédents : pastille qui grandit dans la barre, border-radius et padding qui sautaient).
- Rotation du signe : une seule animation WAAPI sur le wrapper (burst de `playbackRate` à l’ouverture, croisière linéaire, nudge inverse à la fermeture) — les traits d’anneau restent en CSS sur la variante `ask`.
- Contour du dock en `--action-primary` (brand), pas `--ai-border` (violet) : Demander mobile s’aligne sur la marque, pas sur le chrome « chat IA » desktop.

## Problèmes rencontrés

- **Morph top bar** — Faire grandir Demander dans la barre (padding conditionnel, `scaleX`, anim de largeur) produisait sauts, coins cassés, double ouverture (Strict Mode). Abandon au profit du dock bas.
- **FAB vs bulle d’onglet** — Le FAB semblait « évident » puis recouvrait le contenu et contredisait les onglets ; recentrage dans la bottom nav.
- **Animation d’ouverture en deux temps** — Un nudge ease-out puis un tour infini laissait un temps immobile ; remplacé par un seul tour avec accélération initiale continue.
- **Couleur des traits** — Sur fond brand, `currentColor` / opacités héritées rendaient l’anneau noir ou trop blanc ; anneau au repos un peu moins blanc, runners en blanc plein.

## Vérification

- Mobile (~375) : top bar = ☰ + Importer ; bulle Demander ouvre le dock ; tiroir = avatar, Boîte, Corbeille, déconnexion.
- `md` / `lg` : champ Demander toujours en top bar ; sidebar avec en-tête compte.
- Pas de régression : soumission → `/demander?q=…` ; Escape / X ferment le dock.

## Pitch oral (entretien)

> On avait empilé les CTA dans la top bar mobile à chaque feature. On a reposé la question : qu’est-ce qui est navigation, qu’est-ce qui est action, qu’est-ce qui est compte ? Importer reste en haut ; Demander devient la pastille centrale des onglets avec un dock ; le compte et la Boîte descendent dans le tiroir. Moins de boutons en haut, une hiérarchie qu’on peut expliquer en une phrase.

## Suite

- Journal / commit de polish une fois le chrome validé en appareil réel (safe area, clavier).
- Harmoniser éventuellement le contour AI du champ desktop avec la brand si le violet reste un faux ami.
- Captures de référence dans `docs/design/screens/` si on fige ce chrome comme standard.
