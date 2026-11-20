import {
  BEST_SCORE_MARGIN,
  anchorDismissKey,
  isOutilVariantPair,
  matchCompareProposals,
  normalizeCompareKey,
  pairKey,
  reasonPhrase,
  scoreComparePair,
  typesCompatible,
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
    folderId: null,
    ...partial,
  };
}

describe('normalizeCompareKey', () => {
  it('folds accents and case', () => {
    expect(normalizeCompareKey('Dévis')).toBe('devis');
  });
});

describe('typesCompatible', () => {
  it('accepts same type and known pairs', () => {
    expect(typesCompatible('Bail', 'bail')).toBe(true);
    expect(typesCompatible('Bail', 'Avenant')).toBe(true);
    expect(typesCompatible('Devis', 'Facture')).toBe(true);
    expect(typesCompatible('Bail', 'Facture')).toBe(false);
  });
});

describe('isOutilVariantPair', () => {
  it('detects compressé / signé variants of the same title', () => {
    expect(
      isOutilVariantPair(
        'Attestation habitation',
        'Attestation habitation (compressé · moyenne)',
      ),
    ).toBe(true);
    expect(
      isOutilVariantPair(
        'Contrat bail (signé)',
        'Contrat bail',
      ),
    ).toBe(true);
    expect(
      isOutilVariantPair(
        'Devis A (compressé · forte)',
        'Devis A (signé)',
      ),
    ).toBe(true);
    expect(
      isOutilVariantPair('Devis Harmonie', 'Devis Alan'),
    ).toBe(false);
  });
});

describe('scoreComparePair', () => {
  it('rejects incompatible types', () => {
    expect(
      scoreComparePair(
        doc({ id: 'a', title: 'A', type: 'Devis' }),
        doc({ id: 'b', title: 'B', type: 'Bail' }),
      ),
    ).toBeNull();
  });

  it('rejects original vs compressed / signed outil copy', () => {
    expect(
      scoreComparePair(
        doc({
          id: 'new',
          title: 'Attestation habitation (compressé · légère)',
          type: 'Attestation',
          summary: 'Attestation d assurance habitation.',
          facts: [{ label: 'Émetteur', value: 'Assureur' }],
          noticedAt: now,
          folderId: 'f1',
        }),
        doc({
          id: 'old',
          title: 'Attestation habitation',
          type: 'Attestation',
          summary: 'Attestation d assurance habitation.',
          facts: [{ label: 'Émetteur', value: 'Assureur' }],
          noticedAt: now - day,
          folderId: 'f1',
        }),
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

  it('boosts same folder', () => {
    const scored = scoreComparePair(
      doc({
        id: 'a',
        title: 'Quittance mars',
        type: 'Quittance',
        summary: 'Loyer mars.',
        folderId: 'f1',
        noticedAt: now,
      }),
      doc({
        id: 'b',
        title: 'Quittance février',
        type: 'Quittance',
        summary: 'Loyer février.',
        folderId: 'f1',
        noticedAt: now - 30 * day,
      }),
      { sameFolder: true },
    );
    expect(scored).not.toBeNull();
    expect(scored!.reasonKind).toBe('folder');
  });

  it('rejects same broad type with no shared issuer or context', () => {
    expect(
      scoreComparePair(
        doc({
          id: 'lm',
          title: 'LM_2_2025',
          type: 'Facture',
          summary: 'Vente Leroy Merlin à TARUNA SCI.',
          facts: [{ label: 'Émetteur', value: 'Leroy Merlin' }],
          noticedAt: now,
        }),
        doc({
          id: 'taxe',
          title: 'Taxe foncière 2026',
          type: 'Facture',
          summary: 'Taxe foncière due pour l’appartement Lilas.',
          facts: [{ label: 'Montant à payer', value: '860 euros' }],
          noticedAt: now - 2 * day,
        }),
      ),
    ).toBeNull();
  });

  it('rejects broad attestations that only share the type word in the title', () => {
    expect(
      scoreComparePair(
        doc({
          id: 'a',
          title: 'Attestation hébergement',
          type: 'Attestation',
          summary: 'Hébergement à Lyon.',
          noticedAt: now,
        }),
        doc({
          id: 'b',
          title: 'Attestation mutuelle 2025',
          type: 'Attestation',
          summary: 'Couverture santé.',
          noticedAt: now - day,
        }),
      ),
    ).toBeNull();
  });

  it('keeps same-type demarche pairs even without context overlap', () => {
    const scored = scoreComparePair(
      doc({
        id: 'a',
        title: 'Facture magasin',
        type: 'Facture',
        summary: 'Achat outillage.',
        noticedAt: now,
      }),
      doc({
        id: 'b',
        title: 'Taxe locale',
        type: 'Facture',
        summary: 'Impôt foncier.',
        noticedAt: now - day,
      }),
      { inDemarche: true },
    );
    expect(scored).not.toBeNull();
    expect(scored!.reasonKind).toBe('demarche');
  });

  it('keeps same issuer without title overlap', () => {
    const scored = scoreComparePair(
      doc({
        id: 'a',
        title: 'Avis 2026',
        type: 'Avis',
        summary: 'Cotisation annuelle.',
        facts: [{ label: 'Émetteur', value: 'EDF' }],
        noticedAt: now,
      }),
      doc({
        id: 'b',
        title: 'Relevé mars',
        type: 'Avis',
        summary: 'Consommation du trimestre.',
        facts: [{ label: 'Émetteur', value: 'EDF' }],
        noticedAt: now - 5 * day,
      }),
    );
    expect(scored).not.toBeNull();
    expect(scored!.reasonKind).toBe('issuer');
    expect(scored!.reasonDetail).toMatch(/Edf|EDF/i);
  });

  it('scores shared address on bails', () => {
    const scored = scoreComparePair(
      doc({
        id: 'a',
        title: 'Bail Lilas',
        type: 'Bail',
        summary: 'Location T2.',
        facts: [{ label: 'Adresse', value: '12 rue des Lilas Lyon' }],
        noticedAt: now,
      }),
      doc({
        id: 'b',
        title: 'Bail précédent',
        type: 'Bail',
        summary: 'Ancien bail.',
        facts: [{ label: 'Adresse', value: '12 rue des Lilas, Lyon' }],
        noticedAt: now - 40 * day,
      }),
    );
    expect(scored).not.toBeNull();
    expect(scored!.reasonKind).toBe('address');
  });

  it('allows Bail with Avenant', () => {
    const scored = scoreComparePair(
      doc({
        id: 'av',
        title: 'Avenant loyer',
        type: 'Avenant',
        summary: 'Hausse de loyer rue des Lilas.',
        noticedAt: now,
      }),
      doc({
        id: 'bail',
        title: 'Bail Lilas',
        type: 'Bail',
        summary: 'Bail rue des Lilas.',
        noticedAt: now - 10 * day,
      }),
    );
    expect(scored).not.toBeNull();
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

  it('does not rematch a dismissed anchor with another partner', () => {
    const matches = matchCompareProposals(
      [
        doc({
          id: 'anchor',
          title: 'Devis Harmonie santé',
          type: 'Devis',
          summary: 'Mutuelle Harmonie 2027.',
          noticedAt: now,
        }),
        doc({
          id: 'old-a',
          title: 'Devis Alan santé',
          type: 'Devis',
          summary: 'Mutuelle Alan 2026.',
          noticedAt: now - day,
        }),
        doc({
          id: 'old-b',
          title: 'Devis Malakoff santé',
          type: 'Devis',
          summary: 'Mutuelle Malakoff 2025.',
          noticedAt: now - 2 * day,
        }),
      ],
      {
        now,
        dismissed: new Set([
          pairKey('anchor', 'old-a'),
          anchorDismissKey('anchor'),
        ]),
      },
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

  it('requires a clear margin over the second partner', () => {
    const near = doc({
      id: 'anchor',
      title: 'Devis mutuelle santé 2027',
      summary: 'Mutuelle santé famille 2027',
      noticedAt: now,
    });
    const a = doc({
      id: 'p1',
      title: 'Devis mutuelle santé 2026',
      summary: 'Mutuelle santé famille 2026',
      noticedAt: now - day,
    });
    const b = doc({
      id: 'p2',
      title: 'Devis mutuelle santé 2025',
      summary: 'Mutuelle santé famille 2025',
      noticedAt: now - 2 * day,
    });
    const scoredA = scoreComparePair(near, a);
    const scoredB = scoreComparePair(near, b);
    expect(scoredA).not.toBeNull();
    expect(scoredB).not.toBeNull();
    expect(Math.abs(scoredA!.score - scoredB!.score)).toBeLessThan(
      BEST_SCORE_MARGIN,
    );

    // Les deux partenaires sont trop proches : pas de proposition pour l'ancre.
    // (p1 peut encore s'ancrer avec p2 — hors sujet de ce test.)
    const matches = matchCompareProposals([near, a, b], { now });
    expect(matches.every((m) => m.newerId !== 'anchor')).toBe(true);
  });

  it('boosts home proposals that share a demarche', () => {
    const membership = new Map<string, Set<string>>([
      ['a', new Set(['d1'])],
      ['b', new Set(['d1'])],
    ]);
    const matches = matchCompareProposals(
      [
        doc({
          id: 'a',
          title: 'Facture 1',
          type: 'Facture',
          summary: 'Achat divers.',
          noticedAt: now,
        }),
        doc({
          id: 'b',
          title: 'Facture 2',
          type: 'Facture',
          summary: 'Autre achat.',
          noticedAt: now - day,
        }),
      ],
      { now, demarcheMembership: membership },
    );
    expect(matches).toHaveLength(1);
    expect(matches[0]?.reasonKind).toBe('demarche');
  });
});

describe('reasonPhrase', () => {
  it('mentions the type and optional detail', () => {
    expect(reasonPhrase('Devis', 'context')).toMatch(/Devis/);
    expect(reasonPhrase('Avis', 'issuer', 'EDF')).toMatch(/EDF/);
    expect(reasonPhrase('Bail', 'address', '12 rue des Lilas')).toMatch(
      /Lilas/,
    );
  });
});
