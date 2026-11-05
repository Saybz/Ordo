import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFolderAncestors,
  buildFolderPathOptions,
  collectDescendantIds,
  folderDepth,
  inferFolderNavDirection,
  listChildFolders,
  searchFolders,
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

describe('buildFolderPathOptions', () => {
  it('labels each folder with its full path, sorted by path', () => {
    assert.deepEqual(buildFolderPathOptions(folders), [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'A / B' },
      { id: 'c', label: 'A / B / C' },
      { id: 'x', label: 'X' },
    ]);
  });
});

describe('listChildFolders', () => {
  it('returns direct children of a parent, sorted by name', () => {
    assert.deepEqual(
      listChildFolders(folders, null).map((f) => f.id),
      ['a', 'x'],
    );
    assert.deepEqual(
      listChildFolders(folders, 'a').map((f) => f.id),
      ['b'],
    );
    assert.deepEqual(listChildFolders(folders, 'c'), []);
  });
});

describe('searchFolders', () => {
  it('matches name or path without accents', () => {
    assert.deepEqual(
      searchFolders(
        [
          ...folders,
          {
            id: 'imp',
            name: 'Impôts',
            parentId: null,
            updatedAt: '2026-10-09T10:00:00.000Z',
          },
        ],
        'impots',
      ).map((h) => h.id),
      ['imp'],
    );
    assert.deepEqual(
      searchFolders(folders, 'A / B').map((h) => ({
        id: h.id,
        label: h.label,
      })),
      [
        { id: 'b', label: 'A / B' },
        { id: 'c', label: 'A / B / C' },
      ],
    );
    assert.deepEqual(searchFolders(folders, '   '), []);
  });
});

describe('inferFolderNavDirection', () => {
  it('goes forward into a deeper folder and back toward the root', () => {
    assert.equal(folderDepth(folders, null), 0);
    assert.equal(folderDepth(folders, 'c'), 3);
    assert.equal(inferFolderNavDirection(folders, null, 'a'), 'forward');
    assert.equal(inferFolderNavDirection(folders, 'a', 'c'), 'forward');
    assert.equal(inferFolderNavDirection(folders, 'c', 'a'), 'back');
    assert.equal(inferFolderNavDirection(folders, 'a', null), 'back');
  });
});
