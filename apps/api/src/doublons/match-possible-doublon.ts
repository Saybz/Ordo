/**
 * Suspicion de doublon après Notice — déterministe, sans LLM.
 * Plus strict que « À comparer » : même papier, pas la même famille
 * (ex. factures mensuelles EDF avec dates / montants différents).
 */

import {
  isOutilVariantPair,
  normalizeCompareKey,
} from '../comparisons/match-compare-proposals';

export type DoublonCandidate = {
  id: string;
  title: string;
  type: string;
  contentHash: string | null;
  facts: Array<{ label: string; value: string }>;
};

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

const DATE_OR_PERIOD_LABELS = new Set([
  'date',
  'date du document',
  'periode',
  'période',
  'exercice',
  'annee',
  'année',
  'mois',
  'echeance',
  'échéance',
]);

const AMOUNT_LABELS = new Set([
  'total',
  'montant',
  'somme',
  'reste a payer',
  'reste à payer',
  'deja regle',
  'déjà réglé',
  'a payer',
  'à payer',
  'prix',
  'ttc',
  'ht',
]);

function factValues(
  facts: DoublonCandidate['facts'],
  labels: Set<string>,
): string[] {
  const out: string[] = [];
  for (const fact of facts) {
    const label = normalizeCompareKey(fact.label);
    if (
      labels.has(label) ||
      [...labels].some((k) => label.includes(k) || k.includes(label))
    ) {
      const v = normalizeValue(fact.value);
      if (v) out.push(v);
    }
  }
  return out;
}

/** Dates / libellés : accents retirés. Montants : chiffres + séparateur unifié. */
export function normalizeValue(raw: string): string {
  const key = normalizeCompareKey(raw);
  const digits = key.replace(/[^\d.,]/g, '');
  if (digits.length >= 2 && /\d/.test(digits)) {
    // 1 234,56 € → 1234.56 ; 1234.56 → 1234.56
    const compact = digits.replace(/\s/g, '');
    if (compact.includes(',') && compact.includes('.')) {
      return compact.replace(/,/g, '');
    }
    if (compact.includes(',')) {
      return compact.replace(',', '.');
    }
    return compact;
  }
  return key;
}

function issuerOf(facts: DoublonCandidate['facts']): string | null {
  const values = factValues(facts, ISSUER_LABELS);
  return values[0] ?? null;
}

function hasSharedValue(a: string[], b: string[]): boolean {
  if (a.length === 0 || b.length === 0) return false;
  const setB = new Set(b);
  return a.some((v) => setB.has(v));
}

export type DoublonMatch = {
  otherId: string;
  reason: string;
};

/**
 * Cherche un autre Document qui ressemble au **même papier**.
 * Exige : même type, même émetteur, date/période commune **et** montant commun.
 * Même empreinte fichier → pas de suspicion (Copie volontaire / skip hash ailleurs).
 */
export function findPossibleDoublon(
  anchor: DoublonCandidate,
  others: DoublonCandidate[],
): DoublonMatch | null {
  const type = normalizeCompareKey(anchor.type);
  if (!type) return null;

  const issuer = issuerOf(anchor.facts);
  if (!issuer) return null;

  const dates = factValues(anchor.facts, DATE_OR_PERIOD_LABELS);
  const amounts = factValues(anchor.facts, AMOUNT_LABELS);
  if (dates.length === 0 || amounts.length === 0) return null;

  for (const other of others) {
    if (other.id === anchor.id) continue;
    if (isOutilVariantPair(anchor.title, other.title)) continue;
    if (
      anchor.contentHash &&
      other.contentHash &&
      anchor.contentHash === other.contentHash
    ) {
      continue;
    }
    if (normalizeCompareKey(other.type) !== type) continue;
    const otherIssuer = issuerOf(other.facts);
    if (!otherIssuer || otherIssuer !== issuer) continue;

    const otherDates = factValues(other.facts, DATE_OR_PERIOD_LABELS);
    const otherAmounts = factValues(other.facts, AMOUNT_LABELS);
    if (!hasSharedValue(dates, otherDates)) continue;
    if (!hasSharedValue(amounts, otherAmounts)) continue;

    return {
      otherId: other.id,
      reason: `Même type, émetteur, date et montant que « ${truncateTitle(other.title)} »`,
    };
  }
  return null;
}

function truncateTitle(title: string, max = 48): string {
  const t = title.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1)}…`;
}
