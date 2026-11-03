import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creationHint, noticeReason } from '../lib/rangement-copy.ts';

describe('creationHint', () => {
  it('stays quiet when the folder already exists', () => {
    assert.equal(
      creationHint({ path: ['Impôts', '2025'], nouveau: false, aCreer: 0 }),
      null,
    );
  });

  it('names the existing place and the folder still to create', () => {
    assert.equal(
      creationHint({ path: ['Impôts', '2026'], nouveau: true, aCreer: 1 }),
      'Impôts existe déjà. 2026 sera créé.',
    );
  });

  it('names several new levels under an existing place', () => {
    assert.equal(
      creationHint({
        path: ['Impôts', '2026', 'Avis'],
        nouveau: true,
        aCreer: 2,
      }),
      'Impôts existe déjà. 2026 / Avis seront créés.',
    );
  });

  it('says the whole path is new', () => {
    assert.equal(
      creationHint({ path: ['Assurances'], nouveau: true, aCreer: 1 }),
      'Ce dossier sera créé.',
    );
    assert.equal(
      creationHint({ path: ['Énergie', 'EDF'], nouveau: true, aCreer: 2 }),
      'Ces dossiers seront créés.',
    );
  });
});

describe('noticeReason', () => {
  it('keeps the type and the first sentence', () => {
    assert.equal(
      noticeReason({
        type: 'Avis',
        summary:
          'Il s’agit d’un avis d’impôt sur les revenus 2025. Le reste à payer est de 1 240 euros.',
        facts: [],
      }),
      'Avis. Il s’agit d’un avis d’impôt sur les revenus 2025.',
    );
  });

  it('falls back to the type when there is no summary', () => {
    assert.equal(
      noticeReason({ type: 'Facture', summary: null, facts: [] }),
      'Facture',
    );
    assert.equal(noticeReason(null), null);
  });
});
