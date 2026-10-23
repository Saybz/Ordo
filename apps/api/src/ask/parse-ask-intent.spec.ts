import { parseAskIntent } from './parse-ask-intent';

describe('parseAskIntent', () => {
  it('keeps a factual question as answer', () => {
    expect(parseAskIntent('Quel est le préavis de mon bail ?')).toEqual({
      type: 'answer',
    });
  });

  it('detects comparer with current document and a search query', () => {
    expect(
      parseAskIntent('compare-moi ce document avec un autre devis cuisine'),
    ).toEqual({
      type: 'comparer',
      action: 'comparer',
      usesCurrentDocument: true,
      searchQuery: 'devis cuisine',
    });
  });

  it('detects comparer without deictic', () => {
    expect(
      parseAskIntent('Comparer devis Dupont et devis Martin'),
    ).toMatchObject({
      type: 'comparer',
      usesCurrentDocument: false,
    });
  });

  it('detects creer_demarche with a name hint', () => {
    expect(parseAskIntent('Crée une démarche Impôts 2026')).toEqual({
      type: 'creer_demarche',
      action: 'creer_demarche',
      usesCurrentDocument: false,
      name: 'Impôts 2026',
    });
  });

  it('attaches current document when creating a demarche from a fiche', () => {
    expect(parseAskIntent('Crée une démarche avec ce document')).toMatchObject({
      type: 'creer_demarche',
      usesCurrentDocument: true,
      name: 'Nouvelle démarche',
    });
  });
});
