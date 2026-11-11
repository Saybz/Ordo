import {
  parseAskIntent,
  refersToCurrentDocument,
  suggestAskIntents,
} from './parse-ask-intent';

describe('refersToCurrentDocument', () => {
  it('matches « ce document » and common typos', () => {
    expect(refersToCurrentDocument('quel est ce document')).toBe(true);
    expect(refersToCurrentDocument('quel est ce docuement')).toBe(true);
    expect(refersToCurrentDocument('résume ce doc')).toBe(true);
  });

  it('ignores a question without deixis', () => {
    expect(refersToCurrentDocument('Quel est le préavis de mon bail ?')).toBe(
      false,
    );
  });
});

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

  it('detects « mettre en place une démarche pour … »', () => {
    expect(
      parseAskIntent('mettre en place une démarche pour recherche de voiture'),
    ).toEqual({
      type: 'creer_demarche',
      action: 'creer_demarche',
      usesCurrentDocument: false,
      name: 'recherche de voiture',
    });
  });

  it('tolerates typos « mette » / « metter »', () => {
    expect(
      parseAskIntent('mette en place une démarche pour recherche de voiture'),
    ).toMatchObject({
      type: 'creer_demarche',
      name: 'recherche de voiture',
    });
    expect(
      parseAskIntent('metter en place une démarche pour Impôts'),
    ).toMatchObject({
      type: 'creer_demarche',
      name: 'Impôts',
    });
  });

  it('treats any non-factual « démarche » mention as create', () => {
    expect(parseAskIntent('une démarche recherche de voiture')).toMatchObject({
      type: 'creer_demarche',
    });
  });

  it('keeps factual questions about a demarche as answer', () => {
    expect(parseAskIntent('Quelle est ma démarche Impôts ?')).toEqual({
      type: 'answer',
    });
  });

  it('detects ajouter_a_demarche with current document', () => {
    expect(parseAskIntent('ajoute ce document à la démarche Location')).toEqual(
      {
        type: 'ajouter_a_demarche',
        action: 'ajouter_a_demarche',
        usesCurrentDocument: true,
        demarcheQuery: 'Location',
      },
    );
  });

  it('does not treat create wording as add-to-demarche', () => {
    expect(parseAskIntent('Crée une démarche Location')).toMatchObject({
      type: 'creer_demarche',
    });
  });
});

describe('suggestAskIntents', () => {
  it('suggests creating a demarche for organisational wording', () => {
    const suggestions = suggestAskIntents('organise mon dossier voiture');
    expect(suggestions.some((s) => s.action === 'creer_demarche')).toBe(true);
  });
});
