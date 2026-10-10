import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFolderAncestors,
  collectDescendantIds,
} from '../lib/folders-tree.ts';

const folders = [
  { id: 'a', name: 'A', parentId: null, updatedAt: '2026-10-09T10:00:00.000Z' },
  { id: 'b', name: 'B', parentId: 'a', updatedAt: '2026-10-09T10:00:00.000Z' },
  { id: 'c', name: 'C', parentId: 'b', updatedAt: '2026-10-09T10:00:00.000Z' },
  { id: 'x', name: 'X', parentId: null, updatedAt: '2026-10-09T10:00:00.000Z' },
];

describe('collectDescendantIds', () => {
  it('includes the folder and all descendants', () => {
    const blocked = collectDescendantIds(folders, 'a');
    assert.equal(blocked.has('a'), true);
    assert.equal(blocked.has('b'), true);
    assert.equal(blocked.has('c'), true);
    assert.equal(blocked.has('x'), false);
  });
});

describe('buildFolderAncestors', () => {
  it('returns root-to-parent chain without the current folder', () => {
    assert.deepEqual(
      buildFolderAncestors(folders, 'c').map((f) => f.id),
      ['a', 'b'],
    );
    assert.deepEqual(buildFolderAncestors(folders, 'a'), []);
  });
});
