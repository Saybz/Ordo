import assert from 'node:assert/strict';
import test from 'node:test';
import { documentPaths, documentSearchQueryLength } from '../src/index.ts';

test('document paths stay stable for web and API', () => {
  assert.equal(documentPaths.root, 'documents');
  assert.equal(documentPaths.byId('d1'), 'documents/d1');
  assert.equal(documentPaths.download('d1'), 'documents/d1/download');
  assert.equal(documentPaths.copy('d1'), 'documents/d1/copy');
  assert.equal(documentPaths.relire('d1'), 'documents/d1/relire');
  assert.equal(documentPaths.recherche, 'documents/recherche');
});

test('search query bounds are shared by web and API', () => {
  assert.deepEqual(documentSearchQueryLength, { min: 2, max: 200 });
});
