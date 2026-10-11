import assert from 'node:assert/strict';
import test from 'node:test';
import type { FolderSummary } from '@ordo/shared-types';
import { foldersMatching, serverSearchTerm } from '../lib/document-search.ts';

test('short input stays a local filter, longer input goes to the API trimmed', () => {
  assert.equal(serverSearchTerm(''), null);
  assert.equal(serverSearchTerm('  b  '), null);
  assert.equal(serverSearchTerm('  bail '), 'bail');
});

test('search term is capped to the API maximum', () => {
  assert.equal(serverSearchTerm('a'.repeat(250))?.length, 200);
});

test('folders match by name across the whole tree, ignoring accents', () => {
  const folders: FolderSummary[] = [
    { id: 'f1', name: 'Impôts', parentId: null, updatedAt: '' },
    { id: 'f2', name: '2026', parentId: 'f1', updatedAt: '' },
    { id: 'f3', name: 'Logement', parentId: null, updatedAt: '' },
  ];
  assert.deepEqual(
    foldersMatching(folders, 'impot').map((f) => f.id),
    ['f1'],
  );
  assert.deepEqual(
    foldersMatching(folders, '2026').map((f) => f.id),
    ['f2'],
  );
});
