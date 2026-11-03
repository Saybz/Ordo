import type { DocumentNotice, NoticeFact } from '@ordo/shared-types';

const TYPE_LINE = /^type\s*\|\s*(.+)$/i;
const TITLE_LINE = /^titre\s*\|\s*(.+)$/i;
const FACT_LINE = /^fait\s*\|\s*(\d+)\s*\|\s*([^|]+?)\s*\|\s*(.+)$/i;
const SUMMARY_LINE = /^r[ée]sum[ée]\s*\|\s*(.+)$/i;
const ILLEGAL = /ill[ée]gal/i;

const MAX_FACTS = 4;
const MAX_TYPE = 60;
const MAX_TITLE = 80;
const MAX_LABEL = 80;
const MAX_VALUE = 240;
const MAX_SUMMARY = 500;

export type ParsedNotice =
  | { replace: false }
  | {
      replace: true;
      notice: DocumentNotice | null;
      /** Titre proposé pour le Document — hors Notice. */
      proposedTitle: string | null;
    };

/**
 * Lignes `type | …`, `titre | …`, `fait | page | libellé | valeur`, `résumé | …`.
 * « aucune » retire la Notice. Du prose sans ligne `type` ne remplace rien.
 */
export function parseReadingNotice(
  raw: string,
  knownPages: ReadonlySet<number>,
): ParsedNotice {
  const trimmed = raw.trim();
  if (/^aucune\.?$/i.test(trimmed)) {
    return { replace: true, notice: null, proposedTitle: null };
  }

  let type = '';
  let proposedTitle: string | null = null;
  let summary: string | null = null;
  const facts: NoticeFact[] = [];
  const seen = new Set<string>();

  for (const line of splitNoticeLines(trimmed)) {
    const text = line.trim();
    if (!text) continue;

    const typeMatch = TYPE_LINE.exec(text);
    if (typeMatch) {
      if (!type) type = clean(typeMatch[1] ?? '', MAX_TYPE);
      continue;
    }

    const titleMatch = TITLE_LINE.exec(text);
    if (titleMatch) {
      if (!proposedTitle) {
        const next = clean(titleMatch[1] ?? '', MAX_TITLE);
        if (next && !next.includes('|') && !ILLEGAL.test(next)) {
          proposedTitle = stripFileExtension(next);
        }
      }
      continue;
    }

    const summaryMatch = SUMMARY_LINE.exec(text);
    if (summaryMatch) {
      const next = clean(summaryMatch[1] ?? '', MAX_SUMMARY);
      if (next && !ILLEGAL.test(next)) summary = next;
      continue;
    }

    const factMatch = FACT_LINE.exec(text);
    if (!factMatch || facts.length >= MAX_FACTS) continue;
    const page = Number(factMatch[1]);
    const label = clean(factMatch[2] ?? '', MAX_LABEL);
    const value = clean(factMatch[3] ?? '', MAX_VALUE);
    if (!knownPages.has(page) || !label || !value || ILLEGAL.test(value)) {
      continue;
    }
    const key = `${page}|${label}|${value}`;
    if (seen.has(key)) continue;
    seen.add(key);
    facts.push({ label, value, page });
  }

  if (!type || type.includes('|')) return { replace: false };
  if (facts.length === 0 && !summary) return { replace: false };
  return {
    replace: true,
    notice: { type, summary, facts },
    proposedTitle,
  };
}

function clean(value: string, max: number): string {
  return value.replace(/\s+/g, ' ').trim().slice(0, max);
}

function stripFileExtension(value: string): string {
  return value.replace(/\.(pdf|png|jpe?g|webp)$/i, '').trim() || value;
}

/** Le modèle colle parfois plusieurs champs sur une ligne : on les sépare. */
function splitNoticeLines(raw: string): string[] {
  return raw
    .replace(/\s+(?=type\s*\|)/gi, '\n')
    .replace(/\s+(?=titre\s*\|)/gi, '\n')
    .replace(/\s+(?=fait\s*\|)/gi, '\n')
    .replace(/\s+(?=r[ée]sum[ée]\s*\|)/gi, '\n')
    .split('\n');
}
