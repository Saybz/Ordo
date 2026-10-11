import { keepRelevantExcerpts } from './relevant-excerpts';
import type { AskSource } from '@ordo/shared-types';

const sources: AskSource[] = [
  {
    documentId: 'a',
    title: 'Avis',
    location: 'Impôts',
    page: 1,
    excerpt: 'bilan',
  },
  {
    documentId: 'b',
    title: 'Ordonnance',
    location: 'Santé',
    page: 1,
    excerpt: 'traitement',
  },
  {
    documentId: 'c',
    title: 'Compte-rendu',
    location: 'Santé',
    page: 1,
    excerpt: 'sanguin',
  },
];

describe('keepRelevantExcerpts', () => {
  it('keeps every passage when the model gives no line', () => {
    expect(keepRelevantExcerpts('Trois documents [1] [2].', sources)).toEqual({
      answer: 'Trois documents [1] [2].',
      sources,
    });
  });

  it('drops the passages that do not answer and renumbers the citations', () => {
    const result = keepRelevantExcerpts(
      'L’ordonnance [2] et le compte-rendu [3]. L’avis [1] n’est pas médical.\nExtraits : 3, 2',
      sources,
    );
    expect(result.sources.map((source) => source.title)).toEqual([
      'Ordonnance',
      'Compte-rendu',
    ]);
    expect(result.answer).toBe(
      'L’ordonnance [1] et le compte-rendu [2]. L’avis n’est pas médical.',
    );
  });

  it('returns no passage when the line is empty', () => {
    const result = keepRelevantExcerpts(
      'Aucun de ces documents n’est médical.\nExtraits :',
      sources,
    );
    expect(result.sources).toEqual([]);
    expect(result.answer).toBe('Aucun de ces documents n’est médical.');
  });

  it('ignores a number that does not exist', () => {
    const result = keepRelevantExcerpts('Vu [1].\nExtraits : 1, 9', sources);
    expect(result.sources).toEqual([sources[0]]);
    expect(result.answer).toBe('Vu [1].');
  });
});
