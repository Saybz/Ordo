import { parseRangement } from './parse-rangement';

describe('parseRangement', () => {
  it('reads a folder path', () => {
    expect(parseRangement('dossier | Impôts / 2026')).toEqual([
      'Impôts',
      '2026',
    ]);
  });

  it('finds the line among other text and cleans markdown', () => {
    expect(
      parseRangement('Voici ma proposition.\nDossier |  **Logement**  '),
    ).toEqual(['Logement']);
  });

  it('accepts the bare path, or a single line with another label', () => {
    expect(parseRangement('Impôts / 2025')).toEqual(['Impôts', '2025']);
    expect(parseRangement('Avis A | Impôts / 2025')).toEqual([
      'Impôts',
      '2025',
    ]);
    expect(parseRangement('Avis A | Impôts\nautre | Logement')).toBeNull();
  });

  it('proposes nothing for « aucun » or free prose', () => {
    expect(parseRangement('aucun')).toBeNull();
    expect(parseRangement('Aucun.')).toBeNull();
    expect(parseRangement('Je rangerais ça dans Impôts.')).toBeNull();
    expect(
      parseRangement('Le mieux serait de le mettre dans le dossier Impôts'),
    ).toBeNull();
  });

  it('rejects a path that is too deep or has an empty segment', () => {
    expect(parseRangement('dossier | A / B / C / D')).toBeNull();
    expect(parseRangement('dossier | Impôts / / 2026')).toBeNull();
    expect(parseRangement('dossier | Impôts | 2026')).toBeNull();
  });
});
