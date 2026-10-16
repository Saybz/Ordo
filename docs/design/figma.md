# Design Ordo — ancrage Figma

Source de vérité visuelle : fichier Figma **Design-system**.

- **Fichier** : [Design-system](https://www.figma.com/design/wAxc5X7RA1Wtuxmt3xc4qa/Design-system)
- **fileKey** : `wAxc5X7RA1Wtuxmt3xc4qa`
- **Pages** : `Maquette` (`151:437`) · `DS / Foundations` (`2018:2504`) · `DS / Components` (`2018:2505`)

Les screenshots locaux sous `docs/design/screens/` servent de référence **sans** rappeler le MCP Figma. Les tokens CSS iront dans `apps/web` une fois l’export variables reçu.

## Écrans MVP (maquettes)

| Écran                     | node-id     | Lien                                                                                          | Screenshot                                                           |
| ------------------------- | ----------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Home                      | `151:438`   | [ouvrir](https://www.figma.com/design/wAxc5X7RA1Wtuxmt3xc4qa/Design-system?node-id=151-438)   | [home.png](./screens/home.png)                                       |
| Home / Loading            | `2095:770`  | [ouvrir](https://www.figma.com/design/wAxc5X7RA1Wtuxmt3xc4qa/Design-system?node-id=2095-770)  | [home-loading.png](./screens/home-loading.png)                       |
| Documents-list            | `2026:172`  | [ouvrir](https://www.figma.com/design/wAxc5X7RA1Wtuxmt3xc4qa/Design-system?node-id=2026-172)  | [documents-list.png](./screens/documents-list.png)                   |
| Documents-list / Loading  | `2093:2502` | [ouvrir](https://www.figma.com/design/wAxc5X7RA1Wtuxmt3xc4qa/Design-system?node-id=2093-2502) | [documents-list-loading.png](./screens/documents-list-loading.png)   |
| Document-detail           | `2026:327`  | [ouvrir](https://www.figma.com/design/wAxc5X7RA1Wtuxmt3xc4qa/Design-system?node-id=2026-327)  | [document-detail.png](./screens/document-detail.png)                 |
| Document-detail / Loading | `2093:2348` | [ouvrir](https://www.figma.com/design/wAxc5X7RA1Wtuxmt3xc4qa/Design-system?node-id=2093-2348) | [document-detail-loading.png](./screens/document-detail-loading.png) |

## Composants (sélection Figma)

| Composant                       | node-id     | Lien                                                                                          |
| ------------------------------- | ----------- | --------------------------------------------------------------------------------------------- |
| Sidebar                         | `2031:347`  | [ouvrir](https://www.figma.com/design/wAxc5X7RA1Wtuxmt3xc4qa/Design-system?node-id=2031-347)  |
| Header (Top Bar)                | `2031:397`  | [ouvrir](https://www.figma.com/design/wAxc5X7RA1Wtuxmt3xc4qa/Design-system?node-id=2031-397)  |
| Item sidebar                    | `2055:489`  | [ouvrir](https://www.figma.com/design/wAxc5X7RA1Wtuxmt3xc4qa/Design-system?node-id=2055-489)  |
| Finding                         | `2069:1329` | [ouvrir](https://www.figma.com/design/wAxc5X7RA1Wtuxmt3xc4qa/Design-system?node-id=2069-1329) |
| Button create / import document | `2128:3036` | [ouvrir](https://www.figma.com/design/wAxc5X7RA1Wtuxmt3xc4qa/Design-system?node-id=2128-3036) |
| Document (row / list)           | `2032:1701` | [ouvrir](https://www.figma.com/design/wAxc5X7RA1Wtuxmt3xc4qa/Design-system?node-id=2032-1701) |
| Fichier récent                  | `2097:1889` | [ouvrir](https://www.figma.com/design/wAxc5X7RA1Wtuxmt3xc4qa/Design-system?node-id=2097-1889) |

## Écrans absents (composer depuis DS + shell)

Login, register, upload (flux modal ou page) : **pas de frame dédiée**. Réutiliser tokens, Header/Sidebar si session, boutons/champs du DS. Voir skill `ordo-ui`.

## Hors MVP produit (maquette plus large que #17)

Présents dans les frames mais **pas** dans le glossaire / MVP API actuel :

- Section sidebar **MES DÉMARCHES** (entité livrée côté API + navigation #67 ; ajout de Documents #68)
- Champ **Demander à Ordo…** (IA hors MVP)
- Panneaux détail **Actions de l’assistant** / analyse IA
- Page **Tools** / Outils PDF

En implémentation MVP : shell fidèle (Accueil, Mes documents, Favoris, À vérifier, Importer) ; masquer ou désactiver Démarches / IA jusqu’à tranche dédiée. La Corbeille (bas de la Sidebar) est livrée depuis #24, sans frame dédiée : captures dans `screens/corbeille/`.

## Tokens

Exports reçus (`docs/design/exports/`). CSS généré : `apps/web/app/tokens.css`. Voir `tokens.md` pour resync.
