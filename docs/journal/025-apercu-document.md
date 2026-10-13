# Tranche 025 — L'aperçu du Document, à la page citée

> **Métadonnées**  
> **Date** — 2026-10-12  
> **Branche** — `feat/document-preview`  
> **Issues** — [#53](https://github.com/Saybz/Ordo/issues/53)  
> **Références** — [GLOSSARY.md](../../GLOSSARY.md) (Document) · [024-alertes-lecture.md](./024-alertes-lecture.md)

## En une phrase

La fiche est une table de lecture : le papier au centre, l'Alerte juste au-dessus, et une vue pour zoomer.

## Contexte

Une Alerte dit « page 1 » puis envoyait vers une fiche qui ne montrait pas le fichier. Le seul geste était « Ouvrir / télécharger », une URL signée dans un autre onglet. La maquette a déjà l'aperçu paginé.

## Livré

- La fiche est une colonne. Titre, trois icônes (favori, télécharger, supprimer), ligne fichier · PDF ou Image · statut. Plus de panneau latéral, plus d'encadré « analyse à venir ».
- La feuille est le papier : fond blanc, filet. Les pages d'un PDF se suivent, avec un petit écart et la légende « Page N ». Seules les pages proches de l'écran sont dessinées. Les Alertes ouvertes tiennent en une ligne au-dessus ; celle de la page la plus visible passe devant.
- En défilant, le fil d'Ariane, le titre et les trois icônes restent collés en haut, sans jour avec la barre du haut. Le nom du fichier et la ligne d'Alerte défilent. « 2 / 7 » est fixé en bas de l'écran, au-dessus des onglets, à la même taille que dans la vue lecture. Il suit la page visible, et disparaît s'il n'y a qu'une page. Le lien d'une Alerte reste `/documents/:id?page=N` : cette page vient en haut de la pile. Sur l'accueil, les cartes d'Alerte restent dans la largeur de l'écran.
- Toucher une page la soulève : elle grossit un peu, la fiche derrière se floute, puis la pile est là, jusqu'en bas de l'écran. Le PDF n'est pas redessiné pendant le mouvement (copie de la page déjà à l'écran). Au repos, la page ne touche pas les bords. La barre du haut de la vue lecture a un fond plein. « 2 / 7 » flotte en bas, plus petit, par-dessus les pages. Cliquer le voile quitte la vue. Le texte déjà dans le PDF se sélectionne et se copie. Zoom au pincement ou par Agrandir / Réduire. Échap quitte la vue. Ce n'est pas le plein écran du navigateur.
- L'URL signée est lue une fois, puis n'est plus dans la page. `pdfjs-dist` dessine le PDF, parce que le navigateur ne sait pas afficher une page choisie dans la feuille.

## Vérification

- Compte Camille. Facture d'une page : ligne Urgente au-dessus de la feuille, pas de barre de pages, pas de légende. Guide de 11 pages : les feuilles se suivent, trois canvases au plus, « 3 / 11 » suit le défilement. `?page=3` amène la page 3 sous l'en-tête collé. Vue lecture : barre blanche (fermer, titre, page, zoom), pile, flou retiré en fermant, la fiche revient sur la page quittée. 16 px de marge sur 375, pas de défilement horizontal. Pas d'URL signée dans la page.

## Suite

- Le MinIO communautaire renvoie l'origine du navigateur sur l'URL signée. Le CORS par bucket n'y est pas disponible. Si un futur serveur ne renvoie pas cette origine, l'aperçu ne pourra plus lire le fichier.
