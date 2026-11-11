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
