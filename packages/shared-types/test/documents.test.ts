import assert from 'node:assert/strict';
import test from 'node:test';
import { documentPaths } from '../src/index.ts';

test('document paths stay stable for web and API', () => {
  assert.equal(documentPaths.root, 'documents');
  assert.equal(documentPaths.byId('d1'), 'documents/d1');
  assert.equal(documentPaths.download('d1'), 'documents/d1/download');
  assert.equal(documentPaths.copy('d1'), 'documents/d1/copy');
});
