import type { DocumentSummary, ReadingStatus } from '@ordo/shared-types';

export type DocumentRow = {
  id: string;
  title: string;
  readingStatus: ReadingStatus;
  favori: boolean;
  mimeType: string;
  sizeBytes: number;
  originalFilename: string;
  folderId: string | null;
  openedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

/** Ne recopie que les champs publics : jamais storageKey. */
export function toDocumentSummary(document: DocumentRow): DocumentSummary {
  return {
    id: document.id,
    title: document.title,
    readingStatus: document.readingStatus,
    favori: document.favori,
    mimeType: document.mimeType,
    sizeBytes: document.sizeBytes,
    originalFilename: document.originalFilename,
    folderId: document.folderId,
    openedAt: document.openedAt ? document.openedAt.toISOString() : null,
    createdAt: document.createdAt.toISOString(),
    updatedAt: document.updatedAt.toISOString(),
  };
}
