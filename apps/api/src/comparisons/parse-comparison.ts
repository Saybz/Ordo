import type { ComparisonLine, ComparisonSide } from '@ordo/shared-types';

const ECART = /^(?:é|e)cart$/i;
const ILLEGAL = /ill[ée]gal/i;
const EMPTY_SIDE = /^[-–—]+$/;
const PAGE = /^\d+$/;

const MAX_LABEL = 80;
const MAX_VALUE = 240;

export type ParsedComparison =
  { ok: false } | { ok: true; lines: ComparisonLine[] };

/**
 * Lignes `écart | libellé | valeur 1 | page 1 | … | valeur N | page N`.
 * « aucune » : aucun écart. De la prose, ou aucune ligne gardée : illisible.
 * Un côté sans page connue ou sans valeur reste vide.
 */
export function parseComparison(
  raw: string,
  knownPages: readonly ReadonlySet<number>[],
): ParsedComparison {
  const count = knownPages.length;
  if (count < 2) return { ok: false };

  const trimmed = raw.trim();
  if (/^aucune\.?$/i.test(trimmed)) return { ok: true, lines: [] };

  const lines: ComparisonLine[] = [];
  const seen = new Set<string>();

  for (const line of splitLines(trimmed)) {
    const parts = line
      .trim()
      .split('|')
      .map((part) => part.trim());
    if (parts.length < 4 || !ECART.test(parts[0] ?? '')) continue;

    const label = clean(parts[1] ?? '', MAX_LABEL);
    if (!label || ILLEGAL.test(label)) continue;

    const sides: Array<ComparisonSide | null> = [];
    for (let i = 0; i < count; i++) {
      const valueRaw = parts[2 + i * 2] ?? '';
      const pageRaw = parts[3 + i * 2] ?? '';
      const pages = knownPages[i];
      if (!pages) {
        sides.push(null);
        continue;
      }
      sides.push(side(valueRaw, pageRaw, pages));
    }
    if (!sides.some(Boolean)) continue;

    const key = `${label}|${sides.map((s) => `${s?.value ?? ''}:${s?.page ?? ''}`).join('|')}`;
    if (seen.has(key)) continue;
    seen.add(key);
    lines.push({ label, sides });
  }

  if (lines.length === 0) return { ok: false };
  return { ok: true, lines };
}

function side(
  valueRaw: string,
  pageRaw: string,
  pages: ReadonlySet<number>,
): ComparisonSide | null {
  const value = clean(valueRaw, MAX_VALUE);
  if (!value || EMPTY_SIDE.test(value) || ILLEGAL.test(value)) return null;
  if (!PAGE.test(pageRaw)) return null;
  const page = Number(pageRaw);
  if (!pages.has(page)) return null;
  return { value, page };
}

function clean(value: string, max: number): string {
  return value.replace(/\s+/g, ' ').trim().slice(0, max);
}

/** Le modèle colle parfois plusieurs écarts sur une ligne. */
function splitLines(raw: string): string[] {
  return raw.replace(/\s+(?=(?:é|e)cart\s*\|)/gi, '\n').split('\n');
}
