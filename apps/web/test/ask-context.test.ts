import assert from 'node:assert/strict';
import test from 'node:test';
import {
  askContextFromPathname,
  askContextFromSearchParams,
  askContextQuery,
} from '../lib/ask-context.ts';

test('askContextFromPathname reads a document fiche', () => {
  assert.deepEqual(askContextFromPathname('/documents/d1'), {
    documentId: 'd1',
  });
});

test('askContextFromPathname ignores the comparison route', () => {
  assert.deepEqual(askContextFromPathname('/documents/d1/comparer'), {});
});

test('askContextQuery and search params round-trip', () => {
  const q = askContextQuery({ documentId: 'd1', folderId: 'f1' });
  assert.equal(q, 'doc=d1&folder=f1');
  const params = new URLSearchParams(q);
  assert.deepEqual(
    askContextFromSearchParams((key) => params.get(key)),
    { documentId: 'd1', folderId: 'f1' },
  );
});
