import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { collectDescendantIds } from '../lib/folders-tree.ts';

describe('collectDescendantIds', () => {
  const folders = [
    { id: 'a', name: 'A', parentId: null },
    { id: 'b', name: 'B', parentId: 'a' },
    { id: 'c', name: 'C', parentId: 'b' },
    { id: 'x', name: 'X', parentId: null },
  ];

  it('includes the folder and all descendants', () => {
    const blocked = collectDescendantIds(folders, 'a');
    assert.equal(blocked.has('a'), true);
    assert.equal(blocked.has('b'), true);
    assert.equal(blocked.has('c'), true);
    assert.equal(blocked.has('x'), false);
  });
});
