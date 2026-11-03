import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { DocumentSummary, FolderSummary } from '@ordo/shared-types';
import {
  filterLibraryDocuments,
  foldersVisibleForFilter,
  sortLibraryDocuments,
  sortLibraryFolders,
} from '../lib/library-view.ts';

function doc(
  partial: Partial<DocumentSummary> & Pick<DocumentSummary, 'id' | 'title'>,
): DocumentSummary {
  return {
    originalFilename: `${partial.title}.pdf`,
    mimeType: 'application/pdf',
    sizeBytes: 1,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    readingStatus: 'pret',
    favori: false,
    folderId: null,
    openedAt: null,
    source: 'manuel',
    ...partial,
  };
}

describe('library-view', () => {
  it('filters À ranger, PDF and Image', () => {
    const docs = [
      doc({ id: '1', title: 'A', aRanger: true }),
      doc({ id: '2', title: 'B', mimeType: 'image/png' }),
      doc({ id: '3', title: 'C', mimeType: 'application/pdf' }),
    ];
    assert.equal(filterLibraryDocuments(docs, 'a_ranger').length, 1);
    assert.equal(filterLibraryDocuments(docs, 'pdf').length, 2);
    assert.equal(filterLibraryDocuments(docs, 'image')[0]?.id, '2');
  });

  it('sorts by updatedAt desc or name', () => {
    const docs = [
      doc({
        id: 'old',
        title: 'Zed',
        updatedAt: '2026-01-01T00:00:00.000Z',
      }),
      doc({
        id: 'new',
        title: 'Abc',
        updatedAt: '2026-06-01T00:00:00.000Z',
      }),
    ];
    assert.equal(sortLibraryDocuments(docs, 'updated_desc')[0]?.id, 'new');
    assert.equal(sortLibraryDocuments(docs, 'name_asc')[0]?.id, 'new');
  });

  it('hides folders when a document filter is active', () => {
    assert.equal(foldersVisibleForFilter('all'), true);
    assert.equal(foldersVisibleForFilter('pdf'), false);
  });

  it('sorts folders like documents', () => {
    const folders: FolderSummary[] = [
      {
        id: 'f1',
        name: 'Travail',
        parentId: null,
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'f2',
        name: 'Énergie',
        parentId: null,
        updatedAt: '2026-06-01T00:00:00.000Z',
      },
    ];
    assert.equal(sortLibraryFolders(folders, 'updated_desc')[0]?.id, 'f2');
    assert.equal(sortLibraryFolders(folders, 'name_asc')[0]?.name, 'Énergie');
  });
});
