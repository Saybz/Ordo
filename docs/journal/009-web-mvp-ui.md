# Tranche 009 — UI web MVP

> **Métadonnées**  
> **Date** — 2026-10-09  
> **Branche** — `feat/web-mvp-ui`  
> **Issues** — [#17](https://github.com/Saybz/Ordo/issues/17)  
> **Références** — [GLOSSARY.md](../../GLOSSARY.md) · [docs/design/figma.md](../design/figma.md) · suite backend #3–#7

## En une phrase

Le web Next consomme l’API existante (cookie session) pour login, accueil, bibliothèque, détail, upload et vues Favoris / À vérifier, avec tokens DA issus de Figma en local.

## Contexte

Le backend MVP était fermé ; `apps/web` n’affichait que le nom produit. La DA vit dans Figma (crédits MCP limités) : captures d’écran, node-ids et exports Variables ont été ancrés dans `docs/design/` pour coder hors MCP.

## Livré

- Client HTTP `credentials: 'include'` + modules auth / documents / folders / alertes (`@ordo/shared-types`)
- Pages : `/login`, `/`, `/documents`, `/documents/[id]`, `/folders/[id]`, `/favoris`, `/a-verifier`
- Shell Top Bar (Importer = upload multipart) + Sidebar MVP (sans Démarches / Corbeille / IA active)
- Tokens CSS générés depuis exports Figma (`apps/web/app/tokens.css`, script `scripts/figma-tokens-to-css.mjs`)
- Skill `ordo-ui` : lire `docs/design` avant Figma MCP
- `trustPolicyExclude: chokidar` dans `pnpm-workspace.yaml` pour pouvoir rafraîchir le lockfile

### Volontairement absent

CRUD Folder UI, écran Corbeille, Outils PDF, chat « Demander à Ordo », pastille « Prêt », viewer PDF intégré (ouverture via URL signée API).

## Choix techniques

### Cookie depuis le navigateur

Pas de BFF : le cookie `ordo_session` est posé par l’API ; les `fetch` web utilisent `credentials: 'include'`. Gate session via `GET /auth/me`.

### DA en repo

Screenshots + JSON Variables → CSS. Le MCP Figma n’est plus requis pour itérer sur #17.

### Next 16 + cacheComponents

`usePathname` dans le provider auth est enveloppé dans `<Suspense>` au layout pour le prerender.

## Pitch oral (entretien)

> Le web n’a aucune clé MinIO. Il demande à l’API, qui vérifie le propriétaire puis renvoie une URL signée courte. Les pastilles « En analyse » / « Illisible » viennent du statut API, pas du nom de fichier.

## Suite

- PR vers `dev` avec `Closes #17`
- Tranche Folder mutations UI
- Aligner aperçu document / favori toggle API si endpoints manquent
