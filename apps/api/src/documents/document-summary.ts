import type {
  DocumentSource,
  DocumentSummary,
  ReadingStatus,
} from '@ordo/shared-types';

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
  source: DocumentSource;
  createdAt: Date;
  updatedAt: Date;
  rangement?: { dismissedAt: Date | null } | null;
};

/** Jointure qui dit si une proposition est ouverte. Les listes qui montrent la pastille l'incluent. */
export const rangementMark = {
  rangement: { select: { dismissedAt: true } },
} as const;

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
    source: document.source,
    createdAt: document.createdAt.toISOString(),
    updatedAt: document.updatedAt.toISOString(),
    ...(document.rangement !== undefined
      ? {
          aRanger:
            document.rangement != null &&
            document.rangement.dismissedAt == null &&
            document.folderId == null,
        }
      : {}),
  };
}
