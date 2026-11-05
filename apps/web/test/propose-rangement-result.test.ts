import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { DocumentARanger } from '@ordo/shared-types';
import {
  buildProposeRangementResult,
  proposalPathLabel,
} from '../lib/propose-rangement-result.ts';

function aRanger(
  id: string,
  title: string,
  path: string[],
  nouveau = false,
): DocumentARanger {
  return {
    id,
    title,
    readingStatus: 'pret',
    favori: false,
    mimeType: 'application/pdf',
    sizeBytes: 1,
    originalFilename: `${title}.pdf`,
    folderId: null,
    openedAt: null,
    aRanger: true,
    source: 'manuel',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    rangement: { path, nouveau, aCreer: nouveau ? 1 : 0 },
  };
}

describe('proposalPathLabel', () => {
  it('joins the path', () => {
    assert.equal(proposalPathLabel(['Impôts', '2026'], false), 'Impôts / 2026');
  });

  it('marks a new folder', () => {
    assert.equal(proposalPathLabel(['Véhicule'], true), 'Véhicule · nouveau');
  });
});

describe('buildProposeRangementResult', () => {
  it('splits proposed and failed from the snapshot order', () => {
    const snapshot = [
      { id: 'a', title: 'Attestation' },
      { id: 'b', title: 'Facture' },
      { id: 'c', title: 'Contrat' },
    ];
    const result = buildProposeRangementResult(
      snapshot,
      [
        aRanger('c', 'Contrat', ['Logement']),
        aRanger('a', 'Attestation', ['Véhicule'], true),
      ],
      ['b'],
    );
    assert.deepEqual(result.proposed, [
      {
        id: 'a',
        title: 'Attestation',
        path: ['Véhicule'],
        nouveau: true,
      },
      {
        id: 'c',
        title: 'Contrat',
        path: ['Logement'],
        nouveau: false,
      },
    ]);
    assert.deepEqual(result.failed, [{ id: 'b', title: 'Facture' }]);
  });

  it('ignores snapshot ids that left both lists', () => {
    const result = buildProposeRangementResult(
      [{ id: 'gone', title: 'Déjà rangé' }],
      [],
      [],
    );
    assert.deepEqual(result.proposed, []);
    assert.deepEqual(result.failed, []);
  });

  it('accepts a Set of pending ids', () => {
    const result = buildProposeRangementResult(
      [{ id: 'x', title: 'X' }],
      [],
      new Set(['x']),
    );
    assert.equal(result.failed.length, 1);
    assert.equal(result.proposed.length, 0);
  });
});
