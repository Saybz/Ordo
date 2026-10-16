import { parseReadingNotice } from './parse-reading-notice';

describe('parseReadingNotice', () => {
  const pages = new Set([1, 2]);

  it('replaces with nothing when the model says aucune', () => {
    expect(parseReadingNotice('aucune', pages)).toEqual({
      replace: true,
      notice: null,
    });
  });

  it('keeps the previous Notice when the answer has no type line', () => {
    expect(parseReadingNotice('Voici un résumé en prose.', pages)).toEqual({
      replace: false,
    });
  });

  it('keeps a type, four facts, and drops an unknown page or an empty value', () => {
    const raw = [
      'type | Facture',
      'fait | 1 | Émetteur | EDF',
      'fait | 2 | Reste à payer | 40 euros',
      'fait | 1 | Date | 2 mai 2026',
      'fait | 9 | Total | 100 euros',
      'fait | 1 | Référence | ',
      'fait | 2 | Déjà réglé | 0 euro',
      'fait | 1 | Période | 2026',
      'résumé | Facture EDF, reste 40 euros.',
    ].join('\n');

    expect(parseReadingNotice(raw, pages)).toEqual({
      replace: true,
      notice: {
        type: 'Facture',
        summary: 'Facture EDF, reste 40 euros.',
        facts: [
          { label: 'Émetteur', value: 'EDF', page: 1 },
          { label: 'Reste à payer', value: '40 euros', page: 2 },
          { label: 'Date', value: '2 mai 2026', page: 1 },
          { label: 'Déjà réglé', value: '0 euro', page: 2 },
        ],
      },
    });
  });

  it('splits fields glued on one line by the model', () => {
    const raw =
      'type | Facture fait | 1 | Reste à payer | 40 euros fait | 2 | Émetteur | EDF';
    expect(parseReadingNotice(raw, pages)).toEqual({
      replace: true,
      notice: {
        type: 'Facture',
        summary: null,
        facts: [
          { label: 'Reste à payer', value: '40 euros', page: 1 },
          { label: 'Émetteur', value: 'EDF', page: 2 },
        ],
      },
    });
  });

  it('keeps a summary and drops one that calls a clause illegal', () => {
    const kept = parseReadingNotice(
      'type | Courrier\nrésumé | La mairie demande de renouveler l’attestation.',
      pages,
    );
    expect(kept).toEqual({
      replace: true,
      notice: {
        type: 'Courrier',
        summary: 'La mairie demande de renouveler l’attestation.',
        facts: [],
      },
    });

    const dropped = parseReadingNotice(
      'type | Bail\nrésumé | Cette clause est illégale.',
      pages,
    );
    expect(dropped).toEqual({ replace: false });
  });

  it('does not store a type alone, or a type that still contains a field', () => {
    expect(parseReadingNotice('type | Facture', pages)).toEqual({
      replace: false,
    });
    expect(parseReadingNotice('type | 1 | libellé | Avis', pages)).toEqual({
      replace: false,
    });
  });
});
