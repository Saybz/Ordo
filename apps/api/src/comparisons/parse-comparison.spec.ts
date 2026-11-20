import { parseComparison } from './parse-comparison';

describe('parseComparison', () => {
  const pages = [new Set([3, 4]), new Set([2])] as const;

  it('returns no lines when the model says aucune', () => {
    expect(parseComparison('aucune', pages)).toEqual({ ok: true, lines: [] });
  });

  it('rejects prose that cites nothing', () => {
    expect(parseComparison('Ces deux papiers diffèrent.', pages)).toEqual({
      ok: false,
    });
  });

  it('keeps cited gaps and drops an unknown page, an empty side, and an illegal value', () => {
    const raw = [
      'écart | Cotisation annuelle | 212,03 € | 3 | 198,00 € | 2',
      'écart | Franchise | 150 € | 4 | |',
      'écart | Date | 1 mai 2026 | 9 | 2 mai 2026 | 2',
      'écart | Clause | cette clause est illégale | 3 | |',
      'écart | Vide | | | | |',
      'écart | Cotisation annuelle | 212,03 € | 3 | 198,00 € | 2',
    ].join('\n');

    expect(parseComparison(raw, pages)).toEqual({
      ok: true,
      lines: [
        {
          label: 'Cotisation annuelle',
          sides: [
            { value: '212,03 €', page: 3 },
            { value: '198,00 €', page: 2 },
          ],
        },
        {
          label: 'Franchise',
          sides: [{ value: '150 €', page: 4 }, null],
        },
        {
          label: 'Date',
          sides: [null, { value: '2 mai 2026', page: 2 }],
        },
      ],
    });
  });

  it('splits gaps the model glued onto one line', () => {
    const raw =
      'écart | Cotisation annuelle | 212 € | 3 | 198 € | 2 écart | Franchise | 150 € | 4 | |';

    expect(parseComparison(raw, pages).ok).toBe(true);
    if (!parseComparison(raw, pages).ok) return;
    expect(parseComparison(raw, pages)).toMatchObject({
      lines: [{ label: 'Cotisation annuelle' }, { label: 'Franchise' }],
    });
  });

  it('parses three documents', () => {
    const three = [new Set([1]), new Set([2]), new Set([3])] as const;
    const raw = 'écart | Cotisation | 200 € | 1 | 180 € | 2 | 190 € | 3';
    expect(parseComparison(raw, three)).toEqual({
      ok: true,
      lines: [
        {
          label: 'Cotisation',
          sides: [
            { value: '200 €', page: 1 },
            { value: '180 €', page: 2 },
            { value: '190 €', page: 3 },
          ],
        },
      ],
    });
  });

  it('pads missing trailing sides with null', () => {
    const three = [new Set([1]), new Set([2]), new Set([3])] as const;
    const raw = 'écart | Franchise | 150 € | 1 | 100 € | 2';
    expect(parseComparison(raw, three)).toEqual({
      ok: true,
      lines: [
        {
          label: 'Franchise',
          sides: [
            { value: '150 €', page: 1 },
            { value: '100 €', page: 2 },
            null,
          ],
        },
      ],
    });
  });
});
