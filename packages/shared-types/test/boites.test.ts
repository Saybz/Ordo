import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BOITE_BROUILLON_MAX_BYTES,
  BOITE_BROUILLON_MAX_DOCS,
  boitePaths,
} from '../src/index.ts';

test('boite paths stay stable for web and API', () => {
  assert.equal(boitePaths.root, 'boites');
  assert.equal(boitePaths.gmailAutoriser, 'boites/gmail/autoriser');
  assert.equal(boitePaths.gmailRetour, 'boites/gmail/retour');
  assert.equal(boitePaths.byId('b1'), 'boites/b1');
  assert.equal(boitePaths.relever('b1'), 'boites/b1/relever');
  assert.equal(boitePaths.brouillons('b1'), 'boites/b1/brouillons');
});

test('brouillon ceilings stay aligned with Ordo upload', () => {
  assert.equal(BOITE_BROUILLON_MAX_DOCS, 10);
  assert.equal(BOITE_BROUILLON_MAX_BYTES, 20 * 1024 * 1024);
});
