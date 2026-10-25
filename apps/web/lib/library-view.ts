import type { DocumentSummary, FolderSummary } from '@ordo/shared-types';

/** Filtre exclusif sous la recherche de bibliothèque. */
export type LibraryDocFilter = 'all' | 'a_ranger' | 'pdf' | 'image';

/** Tri liste : récents d’abord (défaut) ou nom. */
export type LibrarySort = 'updated_desc' | 'name_asc';

const IMAGE_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);

function isPdf(mimeType: string): boolean {
  return mimeType === 'application/pdf';
}

function isImage(mimeType: string): boolean {
  return IMAGE_MIME.has(mimeType);
}

export function filterLibraryDocuments(
  docs: DocumentSummary[],
  filter: LibraryDocFilter,
): DocumentSummary[] {
  if (filter === 'all') return docs;
  if (filter === 'a_ranger') return docs.filter((d) => Boolean(d.aRanger));
  if (filter === 'pdf') return docs.filter((d) => isPdf(d.mimeType));
  return docs.filter((d) => isImage(d.mimeType));
}

export function sortLibraryDocuments(
  docs: DocumentSummary[],
  sort: LibrarySort,
): DocumentSummary[] {
  const copy = [...docs];
  if (sort === 'name_asc') {
    copy.sort((a, b) =>
      a.title.localeCompare(b.title, 'fr', { sensitivity: 'base' }),
    );
    return copy;
  }
  copy.sort(
    (a, b) =>
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
  return copy;
}

export function sortLibraryFolders(
  folders: FolderSummary[],
  sort: LibrarySort,
): FolderSummary[] {
  const copy = [...folders];
  if (sort === 'name_asc') {
    copy.sort((a, b) =>
      a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }),
    );
    return copy;
  }
  copy.sort(
    (a, b) =>
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
  return copy;
}

/** Avec un filtre document, les dossiers n’ont pas de sens dans la liste. */
export function foldersVisibleForFilter(filter: LibraryDocFilter): boolean {
  return filter === 'all';
}
