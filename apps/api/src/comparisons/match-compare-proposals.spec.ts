import {
  matchCompareProposals,
  normalizeCompareKey,
  pairKey,
  reasonPhrase,
  scoreComparePair,
  type CompareCandidate,
} from './match-compare-proposals';

const day = 24 * 60 * 60 * 1000;
const now = Date.UTC(2026, 10, 9);

function doc(
  partial: Partial<CompareCandidate> & Pick<CompareCandidate, 'id' | 'title'>,
): CompareCandidate {
  return {
    type: 'Devis',
    summary: null,
    facts: [],
    noticedAt: now,
    createdAt: now,
    ...partial,
  };
}

describe('normalizeCompareKey', () => {
  it('folds accents and case', () => {
    expect(normalizeCompareKey('Dévis')).toBe('devis');
  });
});

describe('scoreComparePair', () => {
  it('rejects different types', () => {
    expect(
      scoreComparePair(
        doc({ id: 'a', title: 'A', type: 'Devis' }),
        doc({ id: 'b', title: 'B', type: 'Bail' }),
      ),
    ).toBeNull();
  });

  it('scores same-type recent devis with overlapping summary', () => {
    const scored = scoreComparePair(
      doc({
        id: 'new',
        title: 'Devis Harmonie 2027',
        type: 'Devis',
        summary: 'Proposition mutuelle Harmonie santé 2027.',
        noticedAt: now,
      }),
      doc({
        id: 'old',
        title: 'Devis Alan 2027',
        type: 'Devis',
        summary: 'Proposition mutuelle Alan santé 2027.',
        noticedAt: now - 3 * day,
      }),
    );
    expect(scored).not.toBeNull();
    expect(scored!.score).toBeGreaterThan(28);
    expect(scored!.reasonKind).toBe('context');
  });

  it('boosts demarche pairs', () => {
    const base = scoreComparePair(
      doc({ id: 'a', title: 'Devis A', type: 'Devis', noticedAt: now }),
      doc({
        id: 'b',
        title: 'Devis B',
        type: 'Devis',
        noticedAt: now - 2 * day,
      }),
    );
    const boosted = scoreComparePair(
      doc({ id: 'a', title: 'Devis A', type: 'Devis', noticedAt: now }),
      doc({
        id: 'b',
        title: 'Devis B',
        type: 'Devis',
        noticedAt: now - 2 * day,
      }),
      { inDemarche: true },
    );
    expect(boosted).not.toBeNull();
    expect(boosted!.score).toBeGreaterThan(base?.score ?? 0);
    expect(boosted!.reasonKind).toBe('demarche');
  });
});

describe('matchCompareProposals', () => {
  it('anchors on the newest notice and pairs once', () => {
    const matches = matchCompareProposals(
      [
        doc({
          id: 'd3',
          title: 'Devis C mutuelle 2027',
          summary: 'Mutuelle santé 2027',
          noticedAt: now,
        }),
        doc({
          id: 'd2',
          title: 'Devis B mutuelle 2027',
          summary: 'Mutuelle santé 2027',
          noticedAt: now - 2 * day,
        }),
        doc({
          id: 'd1',
          title: 'Bail appart',
          type: 'Bail',
          noticedAt: now - 1 * day,
        }),
      ],
      { now },
    );
    expect(matches).toHaveLength(1);
    expect(matches[0]?.newerId).toBe('d3');
    expect(matches[0]?.olderId).toBe('d2');
  });

  it('skips dismissed pairs', () => {
    const matches = matchCompareProposals(
      [
        doc({
          id: 'a',
          title: 'Devis 1 santé',
          summary: 'Mutuelle 2027',
          noticedAt: now,
        }),
        doc({
          id: 'b',
          title: 'Devis 2 santé',
          summary: 'Mutuelle 2027',
          noticedAt: now - day,
        }),
      ],
      { now, dismissed: new Set([pairKey('a', 'b')]) },
    );
    expect(matches).toHaveLength(0);
  });

  it('scopes to demarche document ids', () => {
    const matches = matchCompareProposals(
      [
        doc({
          id: 'in1',
          title: 'Devis X',
          summary: 'Offre santé',
          noticedAt: now,
        }),
        doc({
          id: 'out',
          title: 'Devis Y',
          summary: 'Offre santé',
          noticedAt: now - day,
        }),
        doc({
          id: 'in2',
          title: 'Devis Z',
          summary: 'Offre santé',
          noticedAt: now - 2 * day,
        }),
      ],
      { now, demarcheIds: new Set(['in1', 'in2']) },
    );
    expect(matches).toHaveLength(1);
    expect(matches[0]?.olderId).toBe('in2');
  });
});

describe('reasonPhrase', () => {
  it('mentions the type', () => {
    expect(reasonPhrase('Devis', 'context')).toMatch(/Devis/);
  });
});
