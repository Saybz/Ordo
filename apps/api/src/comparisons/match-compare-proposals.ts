/**
 * Matching déterministe pour proposer Comparer.
 * Ancre = document le plus récent ; partenaire = même type + contexte / temporalité.
 * Pas d'appel modèle.
 */

export type CompareCandidate = {
  id: string;
  title: string;
  type: string;
  summary: string | null;
  facts: Array<{ label: string; value: string }>;
  /** Notice.updatedAt (ms) — moment où le Document est devenu comparable. */
  noticedAt: number;
  createdAt: number;
};

export type CompareProposalMatch = {
  newerId: string;
  olderId: string;
  type: string;
  score: number;
  reasonKind: 'demarche' | 'issuer' | 'context' | 'type_recent';
};

const DAY_MS = 24 * 60 * 60 * 1000;
/** Fenêtre d'ancres : Notices posées récemment. */
export const ANCHOR_WINDOW_DAYS = 21;
/** Au-delà, deux docs du même type ne sont plus rapprochés. */
export const PAIR_MAX_GAP_DAYS = 90;
const MAX_PROPOSALS = 3;
const MIN_SCORE_GLOBAL = 28;
const MIN_SCORE_DEMARCHE = 22;

const ISSUER_LABELS = new Set([
  'emetteur',
  'émetteur',
  'assureur',
  'organisme',
  'fournisseur',
  'vendeur',
  'compagnie',
  'banque',
  'employeur',
]);

export function normalizeCompareKey(raw: string): string {
  return raw.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

function tokens(raw: string): Set<string> {
  const parts = normalizeCompareKey(raw)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length >= 3);
  return new Set(parts);
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const t of a) {
    if (b.has(t)) inter += 1;
  }
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

function issuerOf(facts: CompareCandidate['facts']): string | null {
  for (const fact of facts) {
    const label = normalizeCompareKey(fact.label);
    if (
      ISSUER_LABELS.has(label) ||
      [...ISSUER_LABELS].some((k) => label.includes(k))
    ) {
      const v = normalizeCompareKey(fact.value);
      return v.length > 0 ? v : null;
    }
  }
  return null;
}

function daysBetween(a: number, b: number): number {
  return Math.abs(a - b) / DAY_MS;
}

/**
 * Score d'une paire (newer = ancre). `null` = ne pas proposer.
 */
export function scoreComparePair(
  newer: CompareCandidate,
  older: CompareCandidate,
  options: { inDemarche?: boolean } = {},
): { score: number; reasonKind: CompareProposalMatch['reasonKind'] } | null {
  if (newer.id === older.id) return null;
  if (normalizeCompareKey(newer.type) !== normalizeCompareKey(older.type)) {
    return null;
  }

  const gap = daysBetween(newer.noticedAt, older.noticedAt);
  if (gap > PAIR_MAX_GAP_DAYS) return null;

  let score = 12;
  score += Math.max(0, 25 - gap);

  const titleOverlap = jaccard(tokens(newer.title), tokens(older.title));
  const summaryOverlap = jaccard(
    tokens(newer.summary ?? ''),
    tokens(older.summary ?? ''),
  );
  score += titleOverlap * 28 + summaryOverlap * 22;

  const issuerA = issuerOf(newer.facts);
  const issuerB = issuerOf(older.facts);
  let reasonKind: CompareProposalMatch['reasonKind'] = 'type_recent';

  if (issuerA && issuerB && issuerA === issuerB) {
    score += 18;
    reasonKind = 'issuer';
  }

  if (titleOverlap >= 0.12 || summaryOverlap >= 0.12) {
    reasonKind = reasonKind === 'issuer' ? 'issuer' : 'context';
  }

  if (options.inDemarche) {
    score += 16;
    reasonKind = 'demarche';
  }

  const min = options.inDemarche ? MIN_SCORE_DEMARCHE : MIN_SCORE_GLOBAL;
  if (score < min) return null;
  return { score, reasonKind };
}

export function reasonPhrase(
  type: string,
  kind: CompareProposalMatch['reasonKind'],
): string {
  const t = type.trim() || 'document';
  switch (kind) {
    case 'demarche':
      return `Deux « ${t} » dans cette démarche — à comparer ?`;
    case 'issuer':
      return `Nouveau « ${t} » du même émetteur — à comparer ?`;
    case 'context':
      return `Nouveau « ${t} » sur un sujet proche — à comparer ?`;
    default:
      return `Nouveau « ${t} » récent — à comparer avec un autre ?`;
  }
}

/**
 * Pour chaque ancre récente (du plus neuf au plus ancien), le meilleur partenaire plus ancien.
 * Une ancre et un partenaire n'apparaissent qu'une fois.
 */
export function matchCompareProposals(
  candidates: CompareCandidate[],
  options: {
    now?: number;
    demarcheIds?: Set<string>;
    dismissed?: Set<string>;
    max?: number;
  } = {},
): CompareProposalMatch[] {
  const now = options.now ?? Date.now();
  const max = options.max ?? MAX_PROPOSALS;
  const demarcheIds = options.demarcheIds;
  const dismissed = options.dismissed ?? new Set<string>();

  const anchorCut = now - ANCHOR_WINDOW_DAYS * DAY_MS;
  const sorted = [...candidates].sort((a, b) => b.noticedAt - a.noticedAt);
  const anchors = sorted.filter((c) => c.noticedAt >= anchorCut);

  const used = new Set<string>();
  const out: CompareProposalMatch[] = [];

  for (const newer of anchors) {
    if (used.has(newer.id)) continue;
    let best: CompareProposalMatch | null = null;

    for (const older of sorted) {
      if (older.noticedAt > newer.noticedAt) continue;
      if (older.id === newer.id) continue;
      if (used.has(older.id)) continue;
      if (dismissed.has(pairKey(newer.id, older.id))) continue;

      const inDemarche = Boolean(
        demarcheIds?.has(newer.id) && demarcheIds?.has(older.id),
      );
      if (demarcheIds && demarcheIds.size > 0 && !inDemarche) {
        // Mode scoped démarche : uniquement les docs de la démarche.
        continue;
      }

      const scored = scoreComparePair(newer, older, { inDemarche });
      if (!scored) continue;
      if (!best || scored.score > best.score) {
        best = {
          newerId: newer.id,
          olderId: older.id,
          type: newer.type,
          score: scored.score,
          reasonKind: scored.reasonKind,
        };
      }
    }

    if (best) {
      out.push(best);
      used.add(best.newerId);
      used.add(best.olderId);
      if (out.length >= max) break;
    }
  }

  return out;
}

export function pairKey(a: string, b: string): string {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}
