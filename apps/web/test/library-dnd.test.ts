import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { FolderSummary } from '@ordo/shared-types';
import { isValidLibraryDrop } from '../lib/folders-tree.ts';

function folder(
  id: string,
  name: string,
  parentId: string | null,
): FolderSummary {
  return {
    id,
    name,
    parentId,
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('isValidLibraryDrop', () => {
  const folders = [
    folder('a', 'A', null),
    folder('b', 'B', 'a'),
    folder('c', 'C', 'b'),
  ];

  it('refuse un document déjà dans la cible', () => {
    assert.equal(
      isValidLibraryDrop(
        { kind: 'document', id: 'd1', title: 'x', folderId: 'a' },
        { kind: 'folder', folderId: 'a' },
        folders,
      ),
      false,
    );
  });

  it('autorise un document vers un autre Folder ou la racine', () => {
    assert.equal(
      isValidLibraryDrop(
        { kind: 'document', id: 'd1', title: 'x', folderId: 'a' },
        { kind: 'folder', folderId: 'b' },
        folders,
      ),
      true,
    );
    assert.equal(
      isValidLibraryDrop(
        { kind: 'document', id: 'd1', title: 'x', folderId: 'a' },
        { kind: 'root' },
        folders,
      ),
      true,
    );
  });

  it('refuse un Folder sous lui-même ou un descendant', () => {
    assert.equal(
      isValidLibraryDrop(
        { kind: 'folder', id: 'a', name: 'A', parentId: null },
        { kind: 'folder', folderId: 'a' },
        folders,
      ),
      false,
    );
    assert.equal(
      isValidLibraryDrop(
        { kind: 'folder', id: 'a', name: 'A', parentId: null },
        { kind: 'folder', folderId: 'c' },
        folders,
      ),
      false,
    );
  });

  it('autorise un Folder vers un frère ou la racine', () => {
    assert.equal(
      isValidLibraryDrop(
        { kind: 'folder', id: 'c', name: 'C', parentId: 'b' },
        { kind: 'folder', folderId: 'a' },
        folders,
      ),
      true,
    );
    assert.equal(
      isValidLibraryDrop(
        { kind: 'folder', id: 'b', name: 'B', parentId: 'a' },
        { kind: 'root' },
        folders,
      ),
      true,
    );
  });

  it('refuse le no-op Folder (même parent)', () => {
    assert.equal(
      isValidLibraryDrop(
        { kind: 'folder', id: 'b', name: 'B', parentId: 'a' },
        { kind: 'folder', folderId: 'a' },
        folders,
      ),
      false,
    );
  });
});
