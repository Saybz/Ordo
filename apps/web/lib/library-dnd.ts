export type { LibraryDragData, LibraryDropData } from './folders-tree';
export { isValidLibraryDrop } from './folders-tree';

import type { LibraryDragData, LibraryDropData } from './folders-tree';

export function libraryDragId(data: LibraryDragData): string {
  return data.kind === 'document'
    ? `drag-doc:${data.id}`
    : `drag-folder:${data.id}`;
}

export function libraryDropId(data: LibraryDropData): string {
  return data.kind === 'root' ? 'drop-root' : `drop-folder:${data.folderId}`;
}

export function parseLibraryDragData(value: unknown): LibraryDragData | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  if (v.kind === 'document' && typeof v.id === 'string') {
    return {
      kind: 'document',
      id: v.id,
      title: typeof v.title === 'string' ? v.title : '',
      folderId: typeof v.folderId === 'string' ? v.folderId : null,
    };
  }
  if (v.kind === 'folder' && typeof v.id === 'string') {
    return {
      kind: 'folder',
      id: v.id,
      name: typeof v.name === 'string' ? v.name : '',
      parentId: typeof v.parentId === 'string' ? v.parentId : null,
    };
  }
  return null;
}

export function parseLibraryDropData(value: unknown): LibraryDropData | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  if (v.kind === 'root') return { kind: 'root' };
  if (v.kind === 'folder' && typeof v.folderId === 'string') {
    return { kind: 'folder', folderId: v.folderId };
  }
  return null;
}
