import assert from 'node:assert/strict';
import test from 'node:test';
import { boitePaths } from '../src/index.ts';

test('boite paths stay stable for web and API', () => {
  assert.equal(boitePaths.root, 'boites');
  assert.equal(boitePaths.gmailAutoriser, 'boites/gmail/autoriser');
  assert.equal(boitePaths.gmailRetour, 'boites/gmail/retour');
  assert.equal(boitePaths.byId('b1'), 'boites/b1');
  assert.equal(boitePaths.relever('b1'), 'boites/b1/relever');
});
