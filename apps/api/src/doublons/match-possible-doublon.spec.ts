import { findPossibleDoublon } from './match-possible-doublon';

describe('findPossibleDoublon', () => {
  const base = {
    id: 'new',
    title: 'Facture EDF mars',
    type: 'facture',
    contentHash: 'aaa',
    facts: [
      { label: 'émetteur', value: 'EDF' },
      { label: 'date du document', value: '15/03/2026' },
      { label: 'total', value: '84,20 €' },
    ],
  };

  it('matches same type, issuer, date and amount', () => {
    const match = findPossibleDoublon(base, [
      {
        id: 'old',
        title: 'Facture EDF',
        type: 'Facture',
        contentHash: 'bbb',
        facts: [
          { label: 'Émetteur', value: 'EDF' },
          { label: 'Date', value: '15/03/2026' },
          { label: 'Total TTC', value: '84.20' },
        ],
      },
    ]);
    expect(match?.otherId).toBe('old');
    expect(match?.reason).toMatch(/montant/i);
  });

  it('does not match monthly invoices with different dates', () => {
    const match = findPossibleDoublon(base, [
      {
        id: 'feb',
        title: 'Facture EDF février',
        type: 'facture',
        contentHash: 'ccc',
        facts: [
          { label: 'émetteur', value: 'EDF' },
          { label: 'date du document', value: '15/02/2026' },
          { label: 'total', value: '84,20 €' },
        ],
      },
    ]);
    expect(match).toBeNull();
  });

  it('does not match same date but different amount', () => {
    const match = findPossibleDoublon(base, [
      {
        id: 'corrige',
        title: 'Facture EDF corrigée',
        type: 'facture',
        contentHash: 'ddd',
        facts: [
          { label: 'émetteur', value: 'EDF' },
          { label: 'date du document', value: '15/03/2026' },
          { label: 'total', value: '92,00 €' },
        ],
      },
    ]);
    expect(match).toBeNull();
  });

  it('does not match on issuer + type alone', () => {
    const match = findPossibleDoublon(
      {
        ...base,
        facts: [{ label: 'émetteur', value: 'EDF' }],
      },
      [
        {
          id: 'old',
          title: 'Autre',
          type: 'facture',
          contentHash: 'eee',
          facts: [{ label: 'émetteur', value: 'EDF' }],
        },
      ],
    );
    expect(match).toBeNull();
  });

  it('skips exact contentHash pairs (copie / même fichier)', () => {
    const match = findPossibleDoublon(base, [
      {
        id: 'copie',
        title: 'Facture EDF mars',
        type: 'facture',
        contentHash: 'aaa',
        facts: base.facts,
      },
    ]);
    expect(match).toBeNull();
  });

  it('skips outil signed/compressed variants', () => {
    const match = findPossibleDoublon(base, [
      {
        id: 'signe',
        title: 'Facture EDF mars (signé)',
        type: 'facture',
        contentHash: 'fff',
        facts: base.facts,
      },
    ]);
    expect(match).toBeNull();
  });
});
