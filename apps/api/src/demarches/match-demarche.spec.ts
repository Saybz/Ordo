import { matchDemarches } from './match-demarche';

describe('matchDemarches', () => {
  const open = [
    { id: 'm1', name: 'Location Lilas' },
    { id: 'm2', name: 'Impôts 2026' },
    { id: 'm3', name: 'Mutuelle famille' },
  ];

  it('suggests a demarche whose name overlaps the title', () => {
    const hits = matchDemarches(
      {
        title: 'Bail Lilas',
        noticeType: 'Bail',
        noticeSummary: 'Location T2 Lilas.',
      },
      open,
    );
    expect(hits[0]?.id).toBe('m1');
    expect(hits[0]?.reason).toMatch(/proche|Bail|titre/i);
  });

  it('excludes already linked demarches', () => {
    const hits = matchDemarches(
      {
        title: 'Avis Impôts',
        noticeType: 'Avis',
        noticeSummary: 'Impôt sur le revenu.',
      },
      open,
      { excludeIds: new Set(['m2']) },
    );
    expect(hits.every((h) => h.id !== 'm2')).toBe(true);
  });
});
