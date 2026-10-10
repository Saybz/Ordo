# Tokens design

Export Figma Variables (ZIP) → JSON DTCG dans le repo → CSS généré pour `apps/web`.

## Fichiers

| Fichier                                             | Rôle                                               |
| --------------------------------------------------- | -------------------------------------------------- |
| `exports/ordo_primitives.zip` / `ordo_semantic.zip` | Archives d’origine                                 |
| `exports/primitives/ordo-primitives.tokens.json`    | Primitives dézippées                               |
| `exports/semantic/ordo-semantic.tokens.json`        | Sémantiques dézippées                              |
| `apps/web/app/tokens.css`                           | CSS généré (`:root`) — **ne pas éditer à la main** |
| `scripts/figma-tokens-to-css.mjs`                   | Régénération                                       |

## Resync

1. Remplacer les ZIP (ou les JSON) dans `docs/design/exports/`
2. Dézipper si besoin dans `primitives/` et `semantic/`
3. `node scripts/figma-tokens-to-css.mjs`

## Usage web

- Import : `apps/web/app/globals.css` → `@import './tokens.css'`
- Préférer les **sémantiques** en UI : `--background-default`, `--text-primary`, `--action-primary`, `--status-error`, …
- Primitives pour écarts fins : `--spacing-16`, `--radius-md`, `--color-brand-500`, …

## Hors CSS

Placeholders Figma ignorés à la génération : `action name`, `state`, `Etat`.
