import assert from 'node:assert/strict';
import test from 'node:test';
import { alertePaths, documentPaths } from '../src/index.ts';

test('alerte and a-verifier paths stay stable', () => {
  assert.equal(alertePaths.root, 'alertes');
  assert.equal(alertePaths.dismiss('a1'), 'alertes/a1/dismiss');
  assert.equal(documentPaths.aVerifier, 'documents/a-verifier');
});
