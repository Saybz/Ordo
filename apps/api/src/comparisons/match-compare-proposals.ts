/**
 * Matching déterministe pour proposer Comparer.
 * Ancre = Notice récente ; partenaire = type compatible + faits / contexte / lieu.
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
  /** Emplacement unique ; null = racine. */
  folderId: string | null;
};

export type CompareReasonKind =
  | 'demarche'
  | 'folder'
  | 'issuer'
  | 'address'
  | 'reference'
  | 'period'
  | 'context';

export type CompareProposalMatch = {
  newerId: string;
  olderId: string;
  type: string;
  score: number;
  reasonKind: CompareReasonKind;
  /** Détail pour la phrase (émetteur, adresse tronquée, etc.). */
  reasonDetail: string | null;
};

const DAY_MS = 24 * 60 * 60 * 1000;
/** Fenêtre d'ancres : Notices posées récemment. */
export const ANCHOR_WINDOW_DAYS = 21;
/** Au-delà, deux docs ne sont plus rapprochés. */
export const PAIR_MAX_GAP_DAYS = 90;
const MAX_PROPOSALS = 3;
const MIN_SCORE_GLOBAL = 30;
const MIN_SCORE_DEMARCHE = 22;
/** Écart minimum entre le meilleur partenaire et le 2ᵉ. */
export const BEST_SCORE_MARGIN = 6;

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

const ADDRESS_LABELS = new Set([
  'adresse',
  'lieu',
  'logement',
  'bien',
  'immeuble',
  'situation',
]);

const REFERENCE_LABELS = new Set([
  'reference',
  'référence',
  'ref',
  'numero',
  'numéro',
  'n°',
  'contrat',
  'police',
  'dossier',
]);

const PERIOD_LABELS = new Set([
  'periode',
  'période',
  'exercice',
  'annee',
  'année',
  'mois',
  'echeance',
  'échéance',
  'date',
]);

/** Types Notice trop larges : un signal fort (fait / dossier) est exigé. */
const BROAD_TYPES = new Set([
  'facture',
  'attestation',
  'avis',
  'courrier',
  'document',
  'autre',
]);

/**
 * Paires de types compatibles (au-delà de l'égalité stricte).
 * Clé = couple trié normalisé.
 */
const COMPATIBLE_TYPE_PAIRS = new Set([
  pairTypeKey('bail', 'avenant'),
  pairTypeKey('devis', 'facture'),
  pairTypeKey('devis', 'contrat'),
  pairTypeKey('contrat', 'avenant'),
  pairTypeKey('quittance', 'bail'),
]);

export function normalizeCompareKey(raw: string): string {
  return raw.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

/** Suffixes posés par Signer / Compresser (outils.service). */
const OUTIL_TITLE_SUFFIX =
  /\s*\((?:compresse\s*·\s*(?:legere|moyenne|forte)|signe)\)\s*$/i;

function stripOutilTitleSuffix(title: string): string {
  return normalizeCompareKey(title).replace(OUTIL_TITLE_SUFFIX, '').trim();
}

/**
 * Original ↔ version signée / compressée : même papier, pas à Comparer.
 * Détecte le suffixe d’outil et le préfixe du titre source.
 */
export function isOutilVariantPair(titleA: string, titleB: string): boolean {
  const a = normalizeCompareKey(titleA);
  const b = normalizeCompareKey(titleB);
  if (!a || !b || a === b) return false;

  const baseA = stripOutilTitleSuffix(titleA);
  const baseB = stripOutilTitleSuffix(titleB);
  const aDerived = baseA !== a;
  const bDerived = baseB !== b;

  if (aDerived && bDerived) return baseA === baseB && baseA.length > 0;
  if (aDerived) return baseA === b || a.startsWith(`${b} (`);
  if (bDerived) return baseB === a || b.startsWith(`${a} (`);
  return false;
}

function pairTypeKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

export function typesCompatible(typeA: string, typeB: string): boolean {
  const a = normalizeCompareKey(typeA);
  const b = normalizeCompareKey(typeB);
  if (!a || !b) return false;
  if (a === b) return true;
  return COMPATIBLE_TYPE_PAIRS.has(pairTypeKey(a, b));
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

function factValue(
  facts: CompareCandidate['facts'],
  labels: Set<string>,
): string | null {
  for (const fact of facts) {
    const label = normalizeCompareKey(fact.label);
    if (labels.has(label) || [...labels].some((k) => label.includes(k))) {
      const v = normalizeCompareKey(fact.value);
      return v.length > 0 ? v : null;
    }
  }
  return null;
}

function issuerOf(facts: CompareCandidate['facts']): string | null {
  return factValue(facts, ISSUER_LABELS);
}

function addressOf(facts: CompareCandidate['facts']): string | null {
  return factValue(facts, ADDRESS_LABELS);
}

function referenceOf(facts: CompareCandidate['facts']): string | null {
  return factValue(facts, REFERENCE_LABELS);
}

function periodOf(facts: CompareCandidate['facts']): string | null {
  return factValue(facts, PERIOD_LABELS);
}

function daysBetween(a: number, b: number): number {
  return Math.abs(a - b) / DAY_MS;
}

function truncateDetail(raw: string, max = 40): string {
  const t = raw.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1)}…`;
}

export type ScoreCompareResult = {
  score: number;
  reasonKind: CompareReasonKind;
  reasonDetail: string | null;
};

/**
 * Score d'une paire (newer = ancre). `null` = ne pas proposer.
 */
export function scoreComparePair(
  newer: CompareCandidate,
  older: CompareCandidate,
  options: { inDemarche?: boolean; sameFolder?: boolean } = {},
): ScoreCompareResult | null {
  if (newer.id === older.id) return null;
  if (isOutilVariantPair(newer.title, older.title)) return null;
  if (!typesCompatible(newer.type, older.type)) return null;

  const gap = daysBetween(newer.noticedAt, older.noticedAt);
  if (gap > PAIR_MAX_GAP_DAYS) return null;

  let score = 10;
  score += Math.max(0, 22 - gap);

  const sameType =
    normalizeCompareKey(newer.type) === normalizeCompareKey(older.type);
  if (!sameType) {
    // Bail / Avenant etc. : petit bonus pour les paires prévues.
    score += 4;
  }

  const titleOverlap = jaccard(tokens(newer.title), tokens(older.title));
  const summaryOverlap = jaccard(
    tokens(newer.summary ?? ''),
    tokens(older.summary ?? ''),
  );
  score += titleOverlap * 24 + summaryOverlap * 18;

  const issuerA = issuerOf(newer.facts);
  const issuerB = issuerOf(older.facts);
  const addressA = addressOf(newer.facts);
  const addressB = addressOf(older.facts);
  const refA = referenceOf(newer.facts);
  const refB = referenceOf(older.facts);
  const periodA = periodOf(newer.facts);
  const periodB = periodOf(older.facts);

  let reasonKind: CompareReasonKind = 'context';
  let reasonDetail: string | null = null;
  let strongSignal = false;

  if (refA && refB && refA === refB) {
    score += 28;
    reasonKind = 'reference';
    reasonDetail = truncateDetail(refA);
    strongSignal = true;
  }

  if (addressA && addressB && addressTokensClose(addressA, addressB)) {
    score += 24;
    if (reasonKind === 'context') {
      reasonKind = 'address';
      reasonDetail = truncateDetail(addressA);
    }
    strongSignal = true;
  }

  if (issuerA && issuerB && issuerA === issuerB) {
    score += 20;
    if (reasonKind === 'context') {
      reasonKind = 'issuer';
      reasonDetail = truncateDetail(displayIssuer(issuerA));
    }
    strongSignal = true;
  }

  if (periodA && periodB && periodA === periodB) {
    score += 10;
    if (reasonKind === 'context') {
      reasonKind = 'period';
      reasonDetail = truncateDetail(periodA);
    }
  }

  const contentSignal = titleOverlap >= 0.2 || summaryOverlap >= 0.25;
  if (contentSignal) strongSignal = true;

  if (options.sameFolder) {
    score += 14;
    if (reasonKind === 'context' || reasonKind === 'period') {
      reasonKind = 'folder';
      reasonDetail = null;
    }
    strongSignal = true;
  }

  if (options.inDemarche) {
    score += 18;
    reasonKind = 'demarche';
    reasonDetail = null;
    strongSignal = true;
  }

  const typeKey = normalizeCompareKey(newer.type);
  const broad = BROAD_TYPES.has(typeKey);
  const factSignal =
    (issuerA != null && issuerB != null && issuerA === issuerB) ||
    (addressA != null &&
      addressB != null &&
      addressTokensClose(addressA, addressB)) ||
    (refA != null && refB != null && refA === refB);

  // Types larges (Facture, Attestation…) : un fait partagé, un dossier, ou un résumé proche.
  if (broad && !options.inDemarche && !options.sameFolder) {
    if (!factSignal && summaryOverlap < 0.25) return null;
  }

  if (!strongSignal && !options.inDemarche && !options.sameFolder) {
    return null;
  }

  const min = options.inDemarche ? MIN_SCORE_DEMARCHE : MIN_SCORE_GLOBAL;
  if (score < min) return null;
  return { score, reasonKind, reasonDetail };
}

function addressTokensClose(a: string, b: string): boolean {
  if (a === b) return true;
  return jaccard(tokens(a), tokens(b)) >= 0.5;
}

function displayIssuer(normalized: string): string {
  if (!normalized) return normalized;
  return normalized
    .split(/\s+/)
    .map((w) =>
      w.length <= 3 ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1),
    )
    .join(' ');
}

export function reasonPhrase(
  type: string,
  kind: CompareReasonKind,
  detail?: string | null,
): string {
  const t = type.trim() || 'document';
  const d = detail?.trim();
  switch (kind) {
    case 'demarche':
      return `Deux « ${t} » dans cette démarche — à comparer ?`;
    case 'folder':
      return `Deux « ${t} » dans le même dossier — à comparer ?`;
    case 'issuer':
      return d
        ? `Nouveau « ${t} » du même émetteur (${d}) — à comparer ?`
        : `Nouveau « ${t} » du même émetteur — à comparer ?`;
    case 'address':
      return d
        ? `Nouveau « ${t} » pour la même adresse (${d}) — à comparer ?`
        : `Nouveau « ${t} » pour la même adresse — à comparer ?`;
    case 'reference':
      return d
        ? `Nouveau « ${t} » avec la même référence (${d}) — à comparer ?`
        : `Nouveau « ${t} » avec la même référence — à comparer ?`;
    case 'period':
      return d
        ? `Nouveau « ${t} » sur la même période (${d}) — à comparer ?`
        : `Nouveau « ${t} » sur la même période — à comparer ?`;
    default:
      return `Nouveau « ${t} » sur un sujet proche — à comparer ?`;
  }
}

/**
 * Pour chaque ancre récente (du plus neuf au plus ancien), le meilleur partenaire plus ancien.
 * Une ancre et un partenaire n'apparaissent qu'une fois.
 * Le meilleur doit clairement battre le 2ᵉ (marge).
 */
function shareDemarche(
  a: string,
  b: string,
  membership: Map<string, Set<string>> | undefined,
): boolean {
  if (!membership) return false;
  const left = membership.get(a);
  const right = membership.get(b);
  if (!left || !right) return false;
  for (const id of left) {
    if (right.has(id)) return true;
  }
  return false;
}

export function matchCompareProposals(
  candidates: CompareCandidate[],
  options: {
    now?: number;
    /** Mode fiche Démarche : restreindre aux docs liés. */
    demarcheIds?: Set<string>;
    /** Accueil : bonus si deux docs partagent une Démarche. */
    demarcheMembership?: Map<string, Set<string>>;
    dismissedPairs?: Set<string>;
    dismissedAnchors?: Set<string>;
    /** @deprecated préférer dismissedPairs + dismissedAnchors */
    dismissed?: Set<string>;
    max?: number;
  } = {},
): CompareProposalMatch[] {
  const now = options.now ?? Date.now();
  const max = options.max ?? MAX_PROPOSALS;
  const demarcheIds = options.demarcheIds;
  const membership = options.demarcheMembership;

  const dismissedPairs = new Set(options.dismissedPairs ?? []);
  const dismissedAnchors = new Set(options.dismissedAnchors ?? []);
  if (options.dismissed) {
    for (const key of options.dismissed) {
      if (key.startsWith('anchor:')) {
        dismissedAnchors.add(key.slice('anchor:'.length));
      } else {
        dismissedPairs.add(key);
      }
    }
  }

  const anchorCut = now - ANCHOR_WINDOW_DAYS * DAY_MS;
  const sorted = [...candidates].sort((a, b) => b.noticedAt - a.noticedAt);
  const anchors = sorted.filter((c) => c.noticedAt >= anchorCut);

  const used = new Set<string>();
  const out: CompareProposalMatch[] = [];

  for (const newer of anchors) {
    if (used.has(newer.id)) continue;
    if (dismissedAnchors.has(newer.id)) continue;

    const scoredPartners: CompareProposalMatch[] = [];

    for (const older of sorted) {
      if (older.noticedAt > newer.noticedAt) continue;
      if (older.id === newer.id) continue;
      if (used.has(older.id)) continue;
      if (dismissedPairs.has(pairKey(newer.id, older.id))) continue;

      const inScopedDemarche = Boolean(
        demarcheIds?.has(newer.id) && demarcheIds?.has(older.id),
      );
      if (demarcheIds && demarcheIds.size > 0 && !inScopedDemarche) {
        continue;
      }

      const inDemarche =
        inScopedDemarche || shareDemarche(newer.id, older.id, membership);

      const sameFolder =
        newer.folderId != null &&
        older.folderId != null &&
        newer.folderId === older.folderId;

      const scored = scoreComparePair(newer, older, { inDemarche, sameFolder });
      if (!scored) continue;
      scoredPartners.push({
        newerId: newer.id,
        olderId: older.id,
        type: newer.type,
        score: scored.score,
        reasonKind: scored.reasonKind,
        reasonDetail: scored.reasonDetail,
      });
    }

    scoredPartners.sort((a, b) => b.score - a.score);
    const best = scoredPartners[0];
    if (!best) continue;
    const second = scoredPartners[1];
    if (second && best.score - second.score < BEST_SCORE_MARGIN) {
      continue;
    }

    out.push(best);
    used.add(best.newerId);
    used.add(best.olderId);
    if (out.length >= max) break;
  }

  return out;
}

export function pairKey(a: string, b: string): string {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

/** Ancre (documentA) écartée : plus de nouvelle proposition pour ce Document. */
export function anchorDismissKey(documentId: string): string {
  return `anchor:${documentId}`;
}
