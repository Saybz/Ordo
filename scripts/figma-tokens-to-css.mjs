#!/usr/bin/env node
/**
 * Converts Figma variable JSON exports (DTCG) into apps/web/app/tokens.css.
 *
 * Usage: node scripts/figma-tokens-to-css.mjs
 *
 * Sources:
 *   docs/design/exports/primitives/ordo-primitives.tokens.json
 *   docs/design/exports/semantic/ordo-semantic.tokens.json
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const SKIP = new Set(['action name', 'state', 'Etat']);

function walk(obj, path = [], out = []) {
  if (obj && typeof obj === 'object' && '$type' in obj && '$value' in obj) {
    out.push({
      path: path.join('/'),
      type: obj.$type,
      value: obj.$value,
      description: obj.$description,
    });
    return out;
  }
  if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
    for (const [k, v] of Object.entries(obj)) {
      if (k.startsWith('$')) continue;
      walk(v, [...path, k], out);
    }
  }
  return out;
}

function formatValue(type, value, path) {
  if (type === 'color' && value && typeof value === 'object' && value.hex) {
    const a = value.alpha;
    if (a != null && a < 1) {
      const h = value.hex.replace('#', '');
      const full =
        h.length === 3
          ? h
              .split('')
              .map((c) => c + c)
              .join('')
          : h;
      const n = parseInt(full, 16);
      const r = (n >> 16) & 255;
      const g = (n >> 8) & 255;
      const b = n & 255;
      return `rgba(${r}, ${g}, ${b}, ${Number(a.toFixed(4))})`;
    }
    return value.hex;
  }
  if (type === 'number') return `${value}px`;
  if (type === 'string') {
    if (path.includes('font/')) return `"${value}", system-ui, sans-serif`;
    return String(value);
  }
  return String(value);
}

function toCssName(path) {
  return (
    '--' +
    path
      .replaceAll(' ', '-')
      .replaceAll('/', '-')
      .replaceAll('_', '-')
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '')
  );
}

function emitBlock(title, tokens) {
  const lines = [`  /* ${title} */`];
  for (const t of tokens) {
    if (SKIP.has(t.path)) continue;
    const name = toCssName(t.path);
    const val = formatValue(t.type, t.value, t.path);
    const comment = t.description
      ? ` /* ${String(t.description).replace(/\*\//g, '')} */`
      : '';
    lines.push(`  ${name}: ${val};${comment}`);
  }
  return lines.join('\n');
}

const prim = JSON.parse(
  readFileSync(
    join(root, 'docs/design/exports/primitives/ordo-primitives.tokens.json'),
    'utf8',
  ),
);
const sem = JSON.parse(
  readFileSync(
    join(root, 'docs/design/exports/semantic/ordo-semantic.tokens.json'),
    'utf8',
  ),
);

const css = `/* Generated from Figma variable exports — do not edit by hand.
 * Sources:
 *   docs/design/exports/primitives/ordo-primitives.tokens.json
 *   docs/design/exports/semantic/ordo-semantic.tokens.json
 * Regenerate: node scripts/figma-tokens-to-css.mjs
 */

:root {
${emitBlock('Semantic', walk(sem))}

${emitBlock('Primitive', walk(prim))}
}
`;

const outPath = join(root, 'apps/web/app/tokens.css');
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, css);
console.log(`Wrote ${outPath}`);
