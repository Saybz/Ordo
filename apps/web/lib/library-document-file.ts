import { documentPaths } from '@ordo/shared-types';
import { resolveDocumentFileUrl } from '@/lib/api/documents';

/** Plafond partagé téléchargement / partage groupé. */
export const LIBRARY_FILE_BATCH_MAX = 20;

type LibraryFileDoc = {
  id: string;
  originalFilename: string;
  mimeType?: string;
};

/** Récupère le fichier via le proxy session (pas MinIO). */
export async function fetchLibraryDocumentFile(
  doc: LibraryFileDoc,
): Promise<File> {
  const res = await fetch(
    resolveDocumentFileUrl(documentPaths.fichier(doc.id)),
    { credentials: 'include' },
  );
  if (!res.ok) throw new Error('Téléchargement impossible');
  const blob = await res.blob();
  const type = blob.type || doc.mimeType || 'application/octet-stream';
  const name = doc.originalFilename?.trim() || 'document';
  return new File([blob], name, { type });
}
