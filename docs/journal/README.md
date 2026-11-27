# Journal de bord Ordo

Compte rendu par tranche : ce qui a été livré, pourquoi, et quels problèmes ont freiné. Rédigé pour un lecteur externe (recruteur, pair) et pour relire le projet avant un entretien.

## Convention

- **Source de vérité** : ce dossier dans le dépôt Git.
- **Miroir** : Notion (même contenu, lecture confortable). Voir [Notion](#notion) ci-dessous.
- **Voix** : impersonnelle (« L’API expose… », pas « Tu as mis… »).
- **Langue** : français.
- **Longueur** : plus qu’une page courte, moins de deux pages denses (~800–1500 mots).
- **Auteur** : l’agent, en fin de tranche (`ordo-feature`), après que `pnpm check` (ou la partie utile) passe.
- **Numérotation** : `NNN-slug.md` (`000` = socle, puis `001`, `002`…).

## Index (par phase)

Les phases sont définies dans [`phases.mjs`](./phases.mjs) (miroir Notion : une page par phase, tranches en sous-pages).

### Phase 0 — Socle

| Fichier                        | Tranche                                         | Issues                      |
| ------------------------------ | ----------------------------------------------- | --------------------------- |
| [000-socle.md](./000-socle.md) | Socle monorepo, Docker, règles, cadrage produit | — (avant le backlog GitHub) |

### Phase 1 — Fondations API (#1–#7)

| Fichier                                            | Tranche                                                  | Issues                                       |
| -------------------------------------------------- | -------------------------------------------------------- | -------------------------------------------- |
| [001-ci.md](./001-ci.md)                           | CI GitHub Actions (`pnpm check`)                         | [#1](https://github.com/Saybz/Ordo/issues/1) |
| [002-ci-pipeline.md](./002-ci-pipeline.md)         | Pipeline feature → dev → main (quality / unit / semgrep) | suite de #1                                  |
| [003-prisma.md](./003-prisma.md)                   | Prisma User / Document / Folder + M2M                    | [#2](https://github.com/Saybz/Ordo/issues/2) |
| [004-auth-redis.md](./004-auth-redis.md)           | Auth email/mot de passe + sessions Redis                 | [#3](https://github.com/Saybz/Ordo/issues/3) |
| [005-folders-cascade.md](./005-folders-cascade.md) | CRUD Folder + cascade → Corbeille                        | [#4](https://github.com/Saybz/Ordo/issues/4) |
| [006-upload-minio.md](./006-upload-minio.md)       | Upload Document → MinIO                                  | [#7](https://github.com/Saybz/Ordo/issues/7) |
| [007-corbeille-purge.md](./007-corbeille-purge.md) | Job destruction Corbeille 30 jours                       | [#5](https://github.com/Saybz/Ordo/issues/5) |
| [008-alertes.md](./008-alertes.md)                 | Alerte + endpoints À vérifier                            | [#6](https://github.com/Saybz/Ordo/issues/6) |

### Phase 2 — UI web MVP (#17)

| Fichier                                  | Tranche                                           | Issues                                         |
| ---------------------------------------- | ------------------------------------------------- | ---------------------------------------------- |
| [009-web-mvp-ui.md](./009-web-mvp-ui.md) | UI web MVP (login, bibliothèque, accueil, upload) | [#17](https://github.com/Saybz/Ordo/issues/17) |

### Phase 3 — Bibliothèque complète (#20)

| Fichier                                                      | Tranche                                                  | Issues                                         |
| ------------------------------------------------------------ | -------------------------------------------------------- | ---------------------------------------------- |
| [010-favori-toggle.md](./010-favori-toggle.md)               | Favori : PATCH Document + toggle UI détail               | [#23](https://github.com/Saybz/Ordo/issues/23) |
| [011-folders-ui-crud.md](./011-folders-ui-crud.md)           | UI Folders : créer / renommer / déplacer / supprimer     | [#21](https://github.com/Saybz/Ordo/issues/21) |
| [012-document-folder-link.md](./012-document-folder-link.md) | Un Document, un Emplacement : déplacer, copier, importer | [#22](https://github.com/Saybz/Ordo/issues/22) |
| [013-responsive-shell.md](./013-responsive-shell.md)         | Responsive mobile et tablette : cadre + bibliothèque     | [#29](https://github.com/Saybz/Ordo/issues/29) |
| [014-corbeille-ui.md](./014-corbeille-ui.md)                 | Supprimer un Document, Corbeille, restaurer              | [#24](https://github.com/Saybz/Ordo/issues/24) |

### Phase 4 — Lecture et assistant

| Fichier                                                    | Tranche                                                  | Issues                                         |
| ---------------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------- |
| [015-document-reading.md](./015-document-reading.md)       | Lecture du document : texte par page + statut            | [#35](https://github.com/Saybz/Ordo/issues/35) |
| [016-non-lus-recents.md](./016-non-lus-recents.md)         | Non lus, Récents, navigation                             | [#36](https://github.com/Saybz/Ordo/issues/36) |
| [017-pdf-scan-ocr.md](./017-pdf-scan-ocr.md)               | OCR des PDF scannés                                      | [#38](https://github.com/Saybz/Ordo/issues/38) |
| [018-recherche-serveur.md](./018-recherche-serveur.md)     | Recherche serveur dans le texte lu                       | [#40](https://github.com/Saybz/Ordo/issues/40) |
| [019-relire-illisible.md](./019-relire-illisible.md)       | Relire un Document Illisible                             | [#42](https://github.com/Saybz/Ordo/issues/42) |
| [020-demander-ordo.md](./020-demander-ordo.md)             | Demander à Ordo : réponse citée                          | [#44](https://github.com/Saybz/Ordo/issues/44) |
| [021-extraits-pertinents.md](./021-extraits-pertinents.md) | Ne montrer que les extraits qui répondent                | [#46](https://github.com/Saybz/Ordo/issues/46) |
| [022-embeddings-ask.md](./022-embeddings-ask.md)           | Secours par le sens (embeddings)                         | [#47](https://github.com/Saybz/Ordo/issues/47) |
| [023-recherche-sens.md](./023-recherche-sens.md)           | Recherche : secours par le sens                          | [#49](https://github.com/Saybz/Ordo/issues/49) |
| [024-alertes-lecture.md](./024-alertes-lecture.md)         | Alertes nées de la lecture                               | [#51](https://github.com/Saybz/Ordo/issues/51) |
| [025-apercu-document.md](./025-apercu-document.md)         | Aperçu du Document, à la page citée                      | [#53](https://github.com/Saybz/Ordo/issues/53) |
| [026-page-citee.md](./026-page-citee.md)                   | Ouvrir la page citée depuis une réponse ou une recherche | [#53](https://github.com/Saybz/Ordo/issues/53) |
| [027-notice-lecture.md](./027-notice-lecture.md)           | Notice posée à la lecture                                | [#57](https://github.com/Saybz/Ordo/issues/57) |
| [028-en-bref-ui.md](./028-en-bref-ui.md)                   | En bref sur la fiche et rattrapage                       | [#58](https://github.com/Saybz/Ordo/issues/58) |
| [029-ignorer-fait.md](./029-ignorer-fait.md)               | Ignorer un fait faux de la Notice                        | [#59](https://github.com/Saybz/Ordo/issues/59) |
| [030-decrire-a-nouveau.md](./030-decrire-a-nouveau.md)     | Décrire à nouveau une Notice                             | [#59](https://github.com/Saybz/Ordo/issues/59) |
| [031-comparaison-api.md](./031-comparaison-api.md)         | Comparer deux Documents : écarts cités                   | [#63](https://github.com/Saybz/Ordo/issues/63) |
| [032-comparaison-vue.md](./032-comparaison-vue.md)         | Afficher la Comparaison                                  | [#64](https://github.com/Saybz/Ordo/issues/64) |
| [033-demarche-api.md](./033-demarche-api.md)               | Démarche : entité et API                                 | [#66](https://github.com/Saybz/Ordo/issues/66) |
| [034-demarche-nav.md](./034-demarche-nav.md)               | Démarche : navigation et page                            | [#67](https://github.com/Saybz/Ordo/issues/67) |
| [035-demarche-ajouter.md](./035-demarche-ajouter.md)       | Démarche : ajouter des Documents                         | [#68](https://github.com/Saybz/Ordo/issues/68) |

### Phase 5 — Rangement proposé à l’import (#72)

| Fichier                                                      | Tranche                                                  | Issues                                         |
| ------------------------------------------------------------ | -------------------------------------------------------- | ---------------------------------------------- |
| [036-rangement-api.md](./036-rangement-api.md)               | Rangement proposé : poser, accepter, écarter             | [#73](https://github.com/Saybz/Ordo/issues/73) |
| [037-rangement-fiche.md](./037-rangement-fiche.md)           | Rangement proposé : fiche, listes et « À ranger »        | [#74](https://github.com/Saybz/Ordo/issues/74) |
| [038-rangement-rattrapage.md](./038-rangement-rattrapage.md) | Rangement proposé : rattrapage des Documents à la racine | [#75](https://github.com/Saybz/Ordo/issues/75) |

### Phase 6 — Boîte Gmail

| Fichier                                            | Tranche                                  | Issues                                         |
| -------------------------------------------------- | ---------------------------------------- | ---------------------------------------------- |
| [039-boite-connexion.md](./039-boite-connexion.md) | Boîte Gmail : connexion en lecture seule | [#79](https://github.com/Saybz/Ordo/issues/79) |
| [040-boite-relever.md](./040-boite-relever.md)     | Boîte Gmail : relever les pièces jointes | [#80](https://github.com/Saybz/Ordo/issues/80) |

### Phase 7 — Scan mobile (PWA)

| Fichier                              | Tranche                                         | Issues                                         |
| ------------------------------------ | ----------------------------------------------- | ---------------------------------------------- |
| [041-scan-pwa.md](./041-scan-pwa.md) | Scan PWA : multipage, recadrage, PDF → Document | [#85](https://github.com/Saybz/Ordo/issues/85) |

### Phase 8 — Shell mobile (chrome et actions)

| Fichier                                                                                    | Tranche                                                                      | Issues                                                 |
| ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- | ------------------------------------------------------ |
| [042-shell-mobile-actions.md](./042-shell-mobile-actions.md)                               | Top bar allégée, Demander central, compte / Boîte dans le tiroir             | suite [#29](https://github.com/Saybz/Ordo/issues/29)   |
| [043-motion-ui.md](./043-motion-ui.md)                                                     | Entrée de page, cascade listes, empty/toast, reduced-motion                  | polish hors ticket                                     |
| [044-motion-ui-moyennes.md](./044-motion-ui-moyennes.md)                                   | Fiche, menus/modales, pastilles, skeleton → contenu                          | polish hors ticket                                     |
| [045-skeletons-chrome.md](./045-skeletons-chrome.md)                                       | Skeletons listes, chrome dossier stable, OrdoMark Décrire / bordure Demander | polish hors ticket                                     |
| [046-polish-accueil-chrome.md](./046-polish-accueil-chrome.md)                             | Accueil, empty+CTA, skeletons fiche, focus menus/modales                     | polish hors ticket                                     |
| [047-ask-actions.md](./047-ask-actions.md)                                                 | Demander : actions proposées (comparer, créer démarche) + confirm            | [#92](https://github.com/Saybz/Ordo/issues/92)         |
| [048-toasts-actions.md](./048-toasts-actions.md)                                           | Bandeaux import / Boîte / ranger / déplacer + échecs Demander                | polish hors ticket                                     |
| [049-ask-inline-dock.md](./049-ask-inline-dock.md)                                         | Demander en panneau inline (rester sur la fiche)                             | polish hors ticket                                     |
| [050-library-grid.md](./050-library-grid.md)                                               | Vue grille Mes documents / dossiers + bascule mémorisée                      | polish hors ticket                                     |
| [051-document-apercu.md](./051-document-apercu.md)                                         | Miniature grille générée API (MinIO) + GET /apercu                           | polish hors ticket                                     |
| [052-boite-page-ux.md](./052-boite-page-ux.md)                                             | Boîte mail : statut vivant, CTA Relever, récents issus du mail               | polish hors ticket                                     |
| [053-boite-multi-folder.md](./053-boite-multi-folder.md)                                   | Plusieurs Boîtes Gmail + dossier cible par adresse                           | polish hors ticket                                     |
| [054-demarche-list-card.md](./054-demarche-list-card.md)                                   | Liste Démarches : catégories, docs, colonnes, ⋮ + ajout multi                | polish hors ticket                                     |
| [055-shell-home-boite-polish.md](./055-shell-home-boite-polish.md)                         | Sidebar scroll Démarches, survols accueil, erreur Boîte adoucie              | polish hors ticket                                     |
| [056-titre-propose-notice.md](./056-titre-propose-notice.md)                               | Titre proposé après Notice + en-tête fiche truncaté                          | polish hors ticket                                     |
| [057-fiche-fil-ariane.md](./057-fiche-fil-ariane.md)                                       | Fil d’Ariane Folders sur la fiche Document                                   | polish hors ticket                                     |
| [058-en-bref-decrire-prompt.md](./058-en-bref-decrire-prompt.md)                           | En bref avant Notice : prompt Décrire aligné sur la colonne                  | polish hors ticket                                     |
| [059-import-rangement-attente.md](./059-import-rangement-attente.md)                       | Fenêtre import : Ordo lit + OrdoLoader, hiérarchie rassurante                | polish hors ticket                                     |
| [060-import-fermeture-toast.md](./060-import-fermeture-toast.md)                           | Fermeture anticipée import : toast ajouté + Ouvrir                           | polish hors ticket                                     |
| [061-en-bref-en-analyse.md](./061-en-bref-en-analyse.md)                                   | En bref pendant En analyse : colonne + OrdoLoader                            | polish hors ticket                                     |
| [062-vps-hardening.md](./062-vps-hardening.md)                                             | VPS Ubuntu : SSH clé, ufw, Docker (préparation #95)                          | [#95](https://github.com/Saybz/Ordo/issues/95)         |
| [063-vps-compose-prod.md](./063-vps-compose-prod.md)                                       | Compose prod, Caddy, purge Corbeille, runbook deploy                         | [#95](https://github.com/Saybz/Ordo/issues/95)         |
| [064-demo-two-accounts.md](./064-demo-two-accounts.md)                                     | Vitrine démo 1 clic, compte perso discret, seed + reset quotidien            | [#101](https://github.com/Saybz/Ordo/issues/101)       |
| [065-demo-pdfs-realistes.md](./065-demo-pdfs-realistes.md)                                 | Seed démo : 15 PDF A4 avec en-tête, wrap et multipage                        | suite [#101](https://github.com/Saybz/Ordo/issues/101) |
| [066-demo-compare-pair.md](./066-demo-compare-pair.md)                                     | Paire Harmonie / Alan 2027 pour Comparer en démo                             | suite [#101](https://github.com/Saybz/Ordo/issues/101) |
| [067-library-dnd.md](./067-library-dnd.md)                                                 | Drag-and-drop : ranger documents et dossiers                                 | polish hors ticket                                     |
| [068-boite-filtrer-chrome.md](./068-boite-filtrer-chrome.md)                               | Boîte : ignorer logos / bannières à l’import                                 | polish hors ticket                                     |
| [069-corbeille-vider.md](./069-corbeille-vider.md)                                         | Vider la Corbeille (destruction immédiate)                                   | polish hors ticket                                     |
| [070-ask-inline-sheet.md](./070-ask-inline-sheet.md)                                       | Demander : feuille mobile + fermeture au clic document                       | polish hors ticket                                     |
| [071-scan-crop-touch.md](./071-scan-crop-touch.md)                                         | Scanner : recadrage plein écran + preset Document                            | polish hors ticket                                     |
| [072-scan-pages-dnd.md](./072-scan-pages-dnd.md)                                           | Scanner : réordonner les pages au tactile                                    | polish hors ticket                                     |
| [073-scan-crop-desktop.md](./073-scan-crop-desktop.md)                                     | Scanner : recadrage desktop (aperçu + layout)                                | polish hors ticket                                     |
| [074-scan-crop-portal.md](./074-scan-crop-portal.md)                                       | Scanner : recadrage en portail viewport                                      | polish hors ticket                                     |
| [075-scan-crop-desktop-chrome.md](./075-scan-crop-desktop-chrome.md)                       | Scanner : chrome desktop du recadrage                                        | polish hors ticket                                     |
| [076-scan-crop-ux.md](./076-scan-crop-ux.md)                                               | Scanner : pré-cadre, loupe, rotation 90°                                     | polish hors ticket                                     |
| [077-propose-rangement-bilan.md](./077-propose-rangement-bilan.md)                         | Mes documents : bilan après Proposer un dossier                              | polish hors ticket                                     |
| [078-fiche-mobile-chrome.md](./078-fiche-mobile-chrome.md)                                 | Fiche Document : chrome mobile allégé (En bref replié)                       | polish hors ticket                                     |
| [079-folder-picker.md](./079-folder-picker.md)                                             | Sélecteur de dossier : recherche + parcours par niveaux                      | polish hors ticket                                     |
| [080-prod-hardening-demo.md](./080-prod-hardening-demo.md)                                 | Durcissement prod : démo bornée, backups, fail2ban, secrets                  | polish hors ticket                                     |
| [081-demo-llm-ip-throttle.md](./081-demo-llm-ip-throttle.md)                               | Démo : rate-limit IP Ask / Comparer (rafale Redis)                           | polish hors ticket                                     |
| [082-demo-limit-ux.md](./082-demo-limit-ux.md)                                             | Démo : message rassurant + délai (Ask mobile inclus)                         | polish hors ticket                                     |
| [083-demarches-title-link.md](./083-demarches-title-link.md)                               | Démarches : titre nav + liste dense (retard, échéances)                      | polish hors ticket                                     |
| [084-compare-proposals.md](./084-compare-proposals.md)                                     | Proposer Comparer : type, contexte, temporalité (accueil + démarche)         | polish hors ticket                                     |
| [085-invite-register.md](./085-invite-register.md)                                         | Inscription privée : clé d’invitation + plafond perso                        | polish hors ticket                                     |
| [086-demo-login-credit.md](./086-demo-login-credit.md)                                     | Connexion depuis la démo / landing + crédit auteur                           | polish hors ticket                                     |
| [087-compare-gpt-oss-empty.md](./087-compare-gpt-oss-empty.md)                             | Comparaison gpt-oss + matching resserré + UX sans écart                      | bug / polish hors ticket                               |
| [088-compare-proposals-relevance.md](./088-compare-proposals-relevance.md)                 | Propositions Comparer : faits, types, folder, marge, raisons                 | polish hors ticket                                     |
| [089-rangement-match.md](./089-rangement-match.md)                                         | Rangement : pré-match, snap, raison, écarter soft                            | polish hors ticket                                     |
| [090-nav-return.md](./090-nav-return.md)                                                   | Retour contextuel Document / Comparaison (`?from=`)                          | polish hors ticket                                     |
| [091-document-breadcrumb-location.md](./091-document-breadcrumb-location.md)               | Fil d’Ariane : retour + emplacement sur une ligne                            | polish hors ticket                                     |
| [092-demarche-suivi.md](./092-demarche-suivi.md)                                           | Démarche : nextAction, À suivre, Ask ajouter, bandeau fiche                  | polish hors ticket                                     |
| [093-demarche-etapes.md](./093-demarche-etapes.md)                                         | Démarche : étapes ordonnées (prochaine action dérivée)                       | polish hors ticket                                     |
| [094-library-grid-longpress-menu.md](./094-library-grid-longpress-menu.md)                 | Grille : long-press menu, ⋮ overlay sur le média                             | polish hors ticket                                     |
| [095-library-toolbar-ordo.md](./095-library-toolbar-ordo.md)                               | Bibliothèque : outils compact + bandeau Ordo (Décrire / Ranger)              | polish hors ticket                                     |
| [096-library-chrome-density.md](./096-library-chrome-density.md)                           | Bibliothèque : Ordo sous outils, CTA unique, grille dans filtre              | polish hors ticket                                     |
| [097-ranger-bilan-accepter.md](./097-ranger-bilan-accepter.md)                             | Bilan Ranger : accepter dès la liste, pastille À ranger                      | polish hors ticket                                     |
| [098-accueil-hierarchie.md](./098-accueil-hierarchie.md)                                   | Accueil : héros Attention, pastilles suite, Récents allégés                  | polish hors ticket                                     |
| [099-demarches-liste-prochaine.md](./099-demarches-liste-prochaine.md)                     | Démarches : liste resserrée, pastilles échéance, prochaine action            | polish hors ticket                                     |
| [100-demarche-ajouter-parcours.md](./100-demarche-ajouter-parcours.md)                     | Démarche : ajouter docs via parcours dossiers + coches persistantes          | polish hors ticket                                     |
| [101-page-measure-ultrawide.md](./101-page-measure-ultrawide.md)                           | Grands écrans : pageMeasure (list / library / read / narrow)                 | polish hors ticket                                     |
| [102-refonte-ui-choix.md](./102-refonte-ui-choix.md)                                       | Synthèse arbitrages UI : Démarches, Ranger, Accueil, ultrawide               | polish hors ticket                                     |

### Phase 9 — Outils, partage et actions groupées

| Fichier                                                                                    | Tranche                                                                      | Issues                                                 |
| ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- | ------------------------------------------------------ |
| [103-outils-socle.md](./103-outils-socle.md)                                               | Outils PDF : glossaire, ADR 007, hub `/outils`                               | polish hors ticket                                     |
| [104-outils-signatures-signer-compresser.md](./104-outils-signatures-signer-compresser.md) | Signatures CRUD, Signer, Compresser → nouveau Document                       | polish hors ticket                                     |
| [105-compress-ghostscript.md](./105-compress-ghostscript.md)                               | Compression PDF : Ghostscript + seam swappable SaaS                          | polish hors ticket                                     |
| [106-comparaison-multi.md](./106-comparaison-multi.md)                                     | Comparaison 2–4 docs, focus, Démarche, prompt CV                             | polish hors ticket                                     |
| [107-non-lus-triage-nav.md](./107-non-lus-triage-nav.md)                                   | Dock triage Non lus, toast haut, nav `?from=` Non lus / À vérifier           | polish hors ticket                                     |
| [108-boite-memoire-durable.md](./108-boite-memoire-durable.md)                             | Boîte : messages vus survivent au disconnect / reconnect                     | [#163](https://github.com/Saybz/Ordo/issues/163)       |
| [109-boite-empreinte-contenu.md](./109-boite-empreinte-contenu.md)                         | Boîte : SHA-256, skip doublons contenu + toast                               | [#163](https://github.com/Saybz/Ordo/issues/163)       |
| [110-boite-toast-voir-existant.md](./110-boite-toast-voir-existant.md)                     | Boîte : toast Voir l’existant après skip hash                                | [#163](https://github.com/Saybz/Ordo/issues/163)       |
| [111-possible-doublon-notice.md](./111-possible-doublon-notice.md)                         | Possible doublon post-Notice : bandeau + lien vers l’autre                   | [#165](https://github.com/Saybz/Ordo/issues/165)       |
| [112-library-multi-select.md](./112-library-multi-select.md)                               | Bibliothèque : mode sélection + actions groupées                             | [#168](https://github.com/Saybz/Ordo/issues/168)       |
| [113-boite-brouillon-envoyer.md](./113-boite-brouillon-envoyer.md)                         | Boîte : brouillon Gmail avec Documents en PJ                                 | [#169](https://github.com/Saybz/Ordo/issues/169)       |
| [114-non-lus-favoris-lib.md](./114-non-lus-favoris-lib.md)                                 | Non lus / Favoris : filtre, grille, sélection                                | suite [#168](https://github.com/Saybz/Ordo/issues/168) |
| [115-pwa-share-documents.md](./115-pwa-share-documents.md)                                 | PWA : partager Documents via feuille système (Web Share)                     | [#174](https://github.com/Saybz/Ordo/issues/174)       |

## Template

Chaque entrée suit la structure de `000-socle.md` :

1. Métadonnées (date, issues, commits)
2. Contexte
3. Livré
4. Choix techniques et architecturaux
5. Approche produit / découpe en tranches
6. Problèmes rencontrés
7. Comment l’expliquer (oral)
8. Suite

Lier les ADR (`docs/adr/`), le glossaire (`GLOSSARY.md`) et les Issues GitHub plutôt que de tout recopier.

## Notion

L’API Notion **n’accepte pas le mot de passe du compte**. Il faut une **intégration interne** (token secret) et une page parente partagée avec cette intégration.

### Première mise en place (compte gratuit)

1. Créer (ou ouvrir) l’espace Notion personnel.
2. Créer une page racine **Ordo — Journal de bord**.
3. Aller sur [notion.so/my-integrations](https://www.notion.so/my-integrations) → **New integration** → nom `Ordo Journal` → workspace = le tien → Capabilities : Read + Update + Insert content.
4. Copier le **Internal Integration Secret** (commence par `ntn_` ou `secret_`).
5. Sur la page **Ordo — Journal de bord** → `···` → **Connections** → connecter `Ordo Journal`.
6. Copier l’ID de page (dans l’URL : `notion.so/Workspace/Titre-<32caractèreshex>` → les 32 caractères, avec tirets `8-4-4-4-12`).
7. Ajouter en local seulement (jamais committer) dans `.env` :

```env
NOTION_TOKEN=ntn_...
NOTION_JOURNAL_PARENT_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
```

### Sync

```sh
node scripts/sync-journal-to-notion.mjs docs/journal/000-socle.md --replace
```

`--replace` archive l’ancienne page Notion du même titre avant de recréer **sous la page de phase** (`phases.mjs`). Prérequis : `.env` avec `NOTION_TOKEN` et `NOTION_JOURNAL_PARENT_ID` (page connectée à l’intégration).

Pour (re)chapitrer tout le miroir (phases + resync) :

```sh
node scripts/reorganize-journal-notion.mjs
```
