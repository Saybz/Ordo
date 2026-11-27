# Ordo

Assistant administratif personnel. L'application range les documents, signale ce qui compte, et aide à agir. Les réponses importantes citent le document et la page.

## Périmètre du MVP

Livré (`dev`) :

- **Accueil** : alertes « À votre attention » (les plus urgentes d'abord, trois cartes) et documents récents.
- **Bibliothèque** : « Mes documents » (racine) et Folders en arbre. Un Document a un seul Emplacement ; on le déplace ou on le copie (ADR 004). Mode **Sélection** (plusieurs Documents) : déplacer / copier / télécharger / Corbeille ([#168](https://github.com/Saybz/Ordo/issues/168)).
- **Document** : détail en colonne de lecture (les pages d'un PDF se suivent, une image telle quelle ; une Alerte amène la page citée ; toucher une page ouvre une vue lecture avec zoom). Import (PDF, PNG, JPEG, WebP, 20 Mo) vers MinIO, téléchargement par URL signée courte fournie par l'API. Après Notice, suspicion de **possible doublon** (même type + émetteur + date + montant) : bandeau avec lien vers l’autre Document ([#165](https://github.com/Saybz/Ordo/issues/165)).
- **Lecture** : après l'import, l'API extrait le texte (PDF natif, OCR des images et des pages PDF scannées), pose le Statut de lecture (`en analyse` → `prêt` / `illisible`), range le texte par page en base (non exposé au web, hors court extrait de recherche). Un Document `prêt` reçoit une Notice (type, résumé en deux phrases, quelques faits cités par une page) et peut recevoir jusqu'à trois Alertes tirées de ces pages. Un Document encore `illisible` peut être relu (`POST /documents/:id/relire`) depuis la fiche. Une Notice absente peut être posée à la demande (`POST /documents/:id/decrire`) ou en rattrapage pour tous les prêts sans Notice (`POST /documents/notices/rattraper`). La Notice n'apparaît pas dans les listes. Un Document `prêt` à la racine reçoit ensuite un Rangement proposé (Folder existant ou nouveau chemin, tiré de la Notice et des noms de Folders) : accepter (`POST /documents/:id/ranger`) crée les Folders manquants et déplace ; écarter (`POST /documents/:id/rangement/ecarter`) ou déplacer soi-même le retire. La fiche propose d’accepter, de choisir un autre dossier ou d’écarter ; l’accueil et `/a-ranger` rassemblent ceux qui attendent ([#74](https://github.com/Saybz/Ordo/issues/74)). Les prêts à la racine qui ont une Notice et aucune proposition reçoivent la leur à la demande (`POST /documents/rangements/rattraper`, [#75](https://github.com/Saybz/Ordo/issues/75)).
- **Recherche** : la barre de « Mes documents » interroge l'API (`GET /documents/recherche`) sur toute la bibliothèque : texte lu (plein texte Postgres, sans accents), titre, nom de fichier. Si aucun mot ne correspond, les pages les plus proches par le sens. Résultat : Document + pages + court extrait. Pas de réponse rédigée.
- **Demander à Ordo** : question ou action depuis la barre, le dock ou `/demander` (`POST /ask/actions/propose`). Réponse citée (`POST /ask` inchangé en secours) : extraits par mots puis sens, modèle chat completions. **Action proposée** (catalogue : comparer, créer une Démarche) : résumé + confirmation (`POST /ask/actions/confirm`, token Redis) ; le contexte de page (`doc=`) résout « ce document » ; plusieurs cibles → picker. Sans confirmation, aucun effet.
- **Favoris**, **À vérifier** (Documents avec une Alerte ouverte), **Non lus** (fiche pas encore ouverte, pastille « Nouveau »). **Récents** : page hors menu, depuis « Voir tout » sur l'accueil. **Partager** (PWA / Web Share) : ⋮ ou dock sélection → feuille système (Messages, Mail…) avec le fichier via le proxy session ; pas de lien public ([#174](https://github.com/Saybz/Ordo/issues/174)).
- **Corbeille** : suppression d'un Document ou d'un Folder, restauration pendant 30 jours, puis destruction par un job d'ops (ADR 003).
- **Comparaison** : deux à quatre Documents prêts avec Notice, écarts cités par page (matrice desktop, cartes mobile), lecture ponctuelle sans enregistrement. Les propositions « À comparer » restent des paires.
- **Démarche** : objectif nommé qui lie des Documents sans les ranger (ADR 005). Navigation (sidebar, rail, `/demarches`), page, ajout depuis la fiche ou depuis la page.
- **Boîte** : menu du compte, `/boite`. Plusieurs Gmail (ADR 006 : `readonly` + `compose`). Le jeton est chiffré dans l'API ; le web voit l'adresse et le Folder cible (ou racine). **Relever** (`POST /boites/:id/relever`) dépose PDF/images dans ce Folder (sinon racine), Non lus, pastille « Mail » ; messages déjà vus mémorisés par **User + adresse** (survit au disconnect / reconnect) ; skip si même empreinte SHA-256 qu’un Document actif (toast **Voir l’existant**). **Envoyer** : brouillon Gmail avec Documents en PJ (`POST /boites/:id/brouillons`) — Ordo n’envoie pas.
- **Scanner** : PWA installable ; depuis **Importer** → **Scanner** (`/scanner`) : photos (caméra ou galerie) → recadrage plein écran (gestes verrouillés, preset Document optionnel) → PDF multipage → `POST /documents` (`source: manuel`), Non lu. **Importer** → **Fichier** garde le sélecteur PDF/image. Pas de détection de bords ni d’offline ([#85](https://github.com/Saybz/Ordo/issues/85)).
- **Outils PDF** : hub `/outils` (sidebar / tiroir, pas bottom nav). **Signer** : Signature PNG réutilisable (entité hors biblio) posée sur un PDF → nouveau Document. **Compresser** : trois niveaux (`peu` / `moyen` / `beaucoup`) via Ghostscript (secours images Node) → nouveau Document. L’original n’est jamais écrasé ; pas de LLM ([ADR 007](docs/adr/007-outils-pdf.md)).
- **Responsive** : ordinateur, tablette (rail), mobile (onglets + tiroir) — `docs/design/responsive.md`.

Absent pour l'instant : fusion / split PDF, OCR outils.

## Stack

Monorepo pnpm et Turborepo. `apps/web` Next.js. `apps/api` NestJS + Prisma (User, Document, Folder, Démarche, Alerte, Notice, Rangement) + auth sessions Redis. `packages/shared-types` pour les contrats. Postgres, MinIO et Redis via Docker ; seule l'API parle à MinIO (envoi, copie, URL signées, purge).

## Interdits

- Pas de clé de stockage dans le web.
- Le modèle ne lit pas le bucket.
- Pas de secret dans Git.
- Pas de page Outils dans le MVP.

## Agent skills

### Issue tracker

Issues et specs vivent dans GitHub Issues (`Saybz/Ordo`), via `gh`. Voir `docs/agents/issue-tracker.md`. Les PR visent `dev` ; `main` étant la branche par défaut, fermer le ticket à la main après le merge.

### Domain docs

Single-context : `GLOSSARY.md` à la racine, ADRs dans `docs/adr/` (001 monorepo, 002 sessions Redis, 003 cascade Folder et Corbeille, 004 emplacement unique, 005 Démarche lie). Voir `docs/agents/domain.md`.

### Design

`docs/design/` : ancrage Figma (`figma.md`), tokens, composants, convention responsive. Skill `ordo-ui` pour tout écran.

### Journal de bord

Chaque fin de tranche : entrée impersonnelle dans `docs/journal/` (miroir Notion optionnel). Voir `docs/journal/README.md`.
