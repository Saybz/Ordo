# Tranche 036 — Rangement proposé : poser, accepter, écarter

> **Métadonnées**  
> **Date** — 2026-10-17  
> **Branche** — `feat/rangement-api`  
> **Issues** — [#73](https://github.com/Saybz/Ordo/issues/73) · carte [#72](https://github.com/Saybz/Ordo/issues/72)  
> **Références** — [GLOSSARY.md](../../GLOSSARY.md) (Rangement proposé, Emplacement, Notice) · [ADR 004](../adr/004-document-emplacement-unique.md)

## En une phrase

Après la lecture, l'API propose un Folder pour chaque Document importé à la racine ; rien ne bouge tant que l'utilisateur n'a pas accepté.

## Contexte

Un import arrive dans « Mes documents ». Le ranger demandait d'ouvrir le menu « Déplacer vers… » et de chercher le bon Folder, à chaque papier. La Notice dit déjà ce qu'est le papier (type, résumé, émetteur) : c'est assez pour deviner où il va, sans relire tout le texte. La Phase 5 ouvre avec l'API ; l'écran suit en [#74](https://github.com/Saybz/Ordo/issues/74).

## Livré

- Modèle Prisma `Rangement`, un par Document : le chemin en noms (`["Impôts", "2026"]`) et `dismissedAt`. Migration `20261017101916_rangement`.
- À la fin de la lecture, après la Notice et avant le passage en `prêt`, l'API demande un chemin au modèle. Conditions : Document à la racine, Notice posée, proposition jamais écartée. Le modèle reçoit le titre, la Notice et les chemins des Folders du User (200 au plus) ; jamais le texte des pages, jamais le fichier.
- `GET /documents/:id` expose `rangement: { path, nouveau }`. Les noms affichés sont ceux des Folders existants ; `nouveau` dit qu'une partie sera créée.
- `POST /documents/:id/ranger` : une transaction retrouve le chemin dans l'arbre (casse, accents et espaces ignorés), crée les Folders manquants, déplace le Document, retire la proposition.
- `POST /documents/:id/rangement/ecarter` : la proposition ne revient pas, même après une nouvelle lecture.
- `PATCH /documents/:id` qui change l'Emplacement vaut refus : c'est le chemin « Choisir un autre dossier » de la fiche.
- `GET /documents/a-ranger` : Documents à la racine avec une proposition ouverte.
- Contrats `DocumentRangement` et chemins dans `packages/shared-types`, glossaire, `CLAUDE.md`, phase 5 dans `phases.mjs`.

## Choix techniques et architecturaux

**Un chemin en noms, pas un identifiant de Folder.** Entre la lecture et le clic, l'utilisateur peut renommer, supprimer ou créer des Folders. Le chemin est retrouvé au moment d'accepter : un Folder supprimé entre-temps est recréé, un Folder créé entre-temps est réutilisé, sans référence cassée.

**Un verrou Postgres par User pendant l'acceptation.** Rien n'empêche deux Folders du même nom au même niveau. Deux acceptations simultanées vers « Impôts / 2026 » auraient créé deux « 2026 ». `pg_advisory_xact_lock(hashtext(ownerId))` sérialise les acceptations d'un même User, sans contrainte d'unicité qui casserait les Folders homonymes déjà présents. La fonction renvoie `void`, que Prisma ne sait pas lire : elle est appelée dans une sous-requête qui renvoie `1`.

**Proposer dans la lecture, pas après.** La fiche interroge l'API tant que le Document est `en analyse`. Poser la proposition avant `prêt` fait qu'elle est là quand la fiche arrête d'interroger. Un échec du modèle est journalisé et ne change pas le statut.

**Deux appels au modèle à la fois.** Comme pour la Notice, un import groupé envoyait trop d'appels d'un coup. Une file à deux places limite les appels de rangement.

**Le modèle propose, l'API décide.** Le parseur rejette un chemin vide, de plus de trois niveaux, ou dont un niveau ressemble à une phrase (plus de cinq mots, point final). Le modèle n'a ni clé de stockage ni accès aux pages.

## Approche produit

Proposer, jamais ranger seul : l'utilisateur garde la main sur l'Emplacement (ADR 004). Un import fait depuis un Folder n'a pas de proposition : le choix est déjà fait. Refuser une fois suffit, qu'on écarte ou qu'on range ailleurs.

## Problèmes rencontrés

- **Format de réponse.** Le prompt demandait `dossier | Impôts / 2026`. Le modèle répondait souvent `Impôts / 2025`, ou `Avis A | Impôts / 2025` (le titre à la place de « dossier ») : la moitié des réponses étaient rejetées. Le prompt demande maintenant le chemin seul ; le parseur accepte aussi `dossier |` ou un libellé et un seul `|`. Six réponses sur six lisibles sur le même papier.
- **Limite du fournisseur.** Le fournisseur gratuit répond `429` au-delà de deux appels simultanés (attente de 4 à 5 secondes). Avec plusieurs imports en même temps, la Notice comme le rangement peuvent échouer. Le statut reste juste ; le rattrapage [#75](https://github.com/Saybz/Ordo/issues/75) reproposera. Une reprise commune à tous les appels au modèle reste à faire.

## Vérification

- Tests : parseur (chemin seul, `dossier |`, libellé, prose, trop profond), chemins de Folders (accents, homonymes à un autre niveau), service (conditions, échec du modèle, file à deux, création des niveaux manquants, 404 d'un autre User), fiche, refus par déplacement, branchement dans la lecture. `pnpm check` vert.
- API locale, vrai modèle, PDF de test : un avis d'impôt reçoit « Impôts » quand ce Folder existe ; sans Folder, « Impôts / 2025 » marqué nouveau ; accepter crée « Impôts » puis « 2025 » et range ; la proposition suivante voit ces Folders comme existants ; un autre User reçoit 404 ; écarter deux fois renvoie 404. Avec une arborescence existante, une facture EDF va dans « Énergie / EDF ».

## Comment l'expliquer (oral)

> Quand un papier arrive à la racine, Ordo le lit, écrit sa Notice, puis demande au modèle « où je le mets ? » en lui donnant seulement la Notice et les noms des dossiers. Le modèle propose un chemin ; l'API le garde en noms, pas en identifiant, pour qu'il reste valable si les dossiers bougent. Rien ne bouge sans clic : accepter crée ce qui manque et range, sous un verrou pour ne pas créer deux fois le même dossier. Refuser, ou ranger ailleurs, et la proposition ne revient pas.

## Suite

- Écran : bandeau sur la fiche (Ranger, Choisir un autre dossier…, Ignorer), pastille, « À ranger » : [#74](https://github.com/Saybz/Ordo/issues/74).
- Rattrapage des Documents déjà à la racine : [#75](https://github.com/Saybz/Ordo/issues/75).
- Reprise après `429` pour tous les appels au modèle.
