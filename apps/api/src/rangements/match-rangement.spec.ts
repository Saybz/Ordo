import {
  matchExistingRangement,
  preferExistingRangement,
  rangementDismissKey,
  snapRangementPath,
  suggestedFamily,
  yearOf,
} from './match-rangement';

const impôtsTree = [
  'Impôts',
  'Impôts / 2025',
  'Logement',
  'Énergie',
  'Énergie / EDF',
];

describe('suggestedFamily', () => {
  it('maps bail and tax notices', () => {
    expect(
      suggestedFamily(
        { type: 'Bail', summary: 'Location T2', facts: [] },
        'Bail Lilas',
      ),
    ).toBe('Logement');
    expect(
      suggestedFamily(
        {
          type: 'Avis',
          summary: 'Avis d’imposition',
          facts: [{ label: 'Émetteur', value: 'DGFiP' }],
        },
        'Avis 2025',
      ),
    ).toBe('Impôts');
  });
});

describe('matchExistingRangement', () => {
  it('picks Impôts when the notice is a tax avis', () => {
    const match = matchExistingRangement({
      title: 'Avis 2026',
      notice: {
        type: 'Avis',
        summary: 'Avis d’impôt sur les revenus.',
        facts: [{ label: 'Émetteur', value: 'DGFiP' }],
      },
      folderPaths: impôtsTree,
    });
    expect(match).not.toBeNull();
    expect(match!.path[0]).toBe('Impôts');
    expect(match!.createsNew).toBe(false);
    expect(match!.reason).toMatch(/Impôts|Avis/i);
  });

  it('prefers Énergie / EDF when issuer matches', () => {
    const match = matchExistingRangement({
      title: 'Facture mars',
      notice: {
        type: 'Facture',
        summary: 'Électricité.',
        facts: [{ label: 'Émetteur', value: 'EDF' }],
      },
      folderPaths: impôtsTree,
    });
    expect(match?.path).toEqual(['Énergie', 'EDF']);
  });

  it('boosts a path that already contains the year', () => {
    const match = matchExistingRangement({
      title: 'Avis 2025',
      notice: {
        type: 'Avis',
        summary: 'Avis d’impôt 2025.',
        facts: [{ label: 'Émetteur', value: 'DGFiP' }],
      },
      folderPaths: impôtsTree,
    });
    expect(match?.path).toEqual(['Impôts', '2025']);
    expect(match?.reason).toMatch(/année|Impôts|Avis/i);
  });

  it('respects blocked dismiss keys for the root folder', () => {
    const match = matchExistingRangement({
      title: 'Avis',
      notice: {
        type: 'Avis',
        summary: 'Impôt.',
        facts: [{ label: 'Émetteur', value: 'DGFiP' }],
      },
      folderPaths: impôtsTree,
      blocked: new Set([rangementDismissKey('Avis', ['Impôts'])]),
    });
    expect(match).toBeNull();
  });
});

describe('snapRangementPath', () => {
  it('reuses existing casing and drops invented deep trees', () => {
    const snapped = snapRangementPath(
      ['impots', '2026', 'divers'],
      impôtsTree,
      {
        title: 'Avis',
        notice: {
          type: 'Avis',
          summary: 'Impôt 2026.',
          facts: [],
        },
      },
    );
    expect(snapped).not.toBeNull();
    expect(snapped!.path[0]).toBe('Impôts');
    expect(snapped!.path.length).toBeLessThanOrEqual(2);
  });

  it('keeps a single new root folder when nothing matches', () => {
    const snapped = snapRangementPath(['Santé'], [], {
      title: 'Ordonnance',
      notice: { type: 'Ordonnance', summary: 'Prescription.', facts: [] },
    });
    expect(snapped).toEqual({
      path: ['Santé'],
      reason: 'Nouveau dossier « Santé »',
      createsNew: true,
    });
  });

  it('returns null when the proposed path is blocked', () => {
    expect(
      snapRangementPath(['Impôts', '2026'], impôtsTree, {
        title: 'Avis',
        notice: { type: 'Avis', summary: 'Impôt 2026.', facts: [] },
        blocked: new Set([rangementDismissKey('Avis', ['Impôts'])]),
      }),
    ).toBeNull();
  });

  it('returns an exact existing path without creating', () => {
    const snapped = snapRangementPath(['Énergie', 'EDF'], impôtsTree, {
      title: 'Facture',
      notice: {
        type: 'Facture',
        summary: 'Électricité.',
        facts: [{ label: 'Émetteur', value: 'EDF' }],
      },
    });
    expect(snapped).toEqual({
      path: ['Énergie', 'EDF'],
      reason: 'Dossier existant « Énergie / EDF »',
      createsNew: false,
    });
  });

  it('allows creating issuer under a parent that already has children', () => {
    const snapped = snapRangementPath(['Énergie', 'Engie'], impôtsTree, {
      title: 'Facture Engie',
      notice: {
        type: 'Facture',
        summary: 'Gaz.',
        facts: [{ label: 'Émetteur', value: 'Engie' }],
      },
    });
    expect(snapped).toEqual({
      path: ['Énergie', 'Engie'],
      reason: 'Sous « Énergie » (Engie)',
      createsNew: true,
    });
  });
});

describe('preferExistingRangement', () => {
  it('falls back to an existing folder instead of a deep new tree', () => {
    const preferred = preferExistingRangement(
      {
        path: ['Archives', '2026', 'Divers'],
        reason: 'x',
        createsNew: true,
      },
      impôtsTree,
      {
        title: 'Avis',
        notice: {
          type: 'Avis',
          summary: 'Impôt.',
          facts: [{ label: 'Émetteur', value: 'DGFiP' }],
        },
      },
    );
    expect(preferred.createsNew).toBe(false);
    expect(preferred.path[0]).toBe('Impôts');
  });

  it('keeps a single new root when nothing solid exists', () => {
    const preferred = preferExistingRangement(
      {
        path: ['Santé'],
        reason: 'Nouveau dossier « Santé »',
        createsNew: true,
      },
      ['Logement'],
      {
        title: 'Ordonnance',
        notice: { type: 'Ordonnance', summary: 'Prescription.', facts: [] },
      },
    );
    expect(preferred).toEqual({
      path: ['Santé'],
      reason: 'Nouveau dossier « Santé »',
      createsNew: true,
    });
  });

  it('keeps a new year under an existing parent', () => {
    const preferred = preferExistingRangement(
      {
        path: ['Impôts', '2026'],
        reason: 'Sous « Impôts » (2026)',
        createsNew: true,
      },
      impôtsTree,
      {
        title: 'Courrier 2026',
        notice: {
          type: 'Courrier',
          summary: 'Lettre diverse 2026.',
          facts: [],
        },
      },
    );
    expect(preferred.path).toEqual(['Impôts', '2026']);
    expect(preferred.createsNew).toBe(true);
  });
});

describe('suggestedFamily edge cases', () => {
  it('maps a facture énergie from type + haystack', () => {
    expect(
      suggestedFamily(
        { type: 'Facture', summary: 'Contrat électricité EDF.', facts: [] },
        'Facture',
      ),
    ).toBe('Énergie');
  });
});

describe('yearOf', () => {
  it('extracts a year from facts', () => {
    expect(
      yearOf(
        {
          type: 'Avis',
          summary: null,
          facts: [{ label: 'Année', value: '2025' }],
        },
        'x',
      ),
    ).toBe('2025');
  });
});
