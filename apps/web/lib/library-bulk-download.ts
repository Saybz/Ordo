import { documentPaths } from '@ordo/shared-types';
import { resolveDocumentFileUrl } from '@/lib/api/documents';

export const LIBRARY_BULK_DOWNLOAD_MAX = 20;

/** Télécharge un fichier via le proxy session (pas MinIO). */
export async function downloadLibraryDocument(doc: {
  id: string;
  originalFilename: string;
}): Promise<void> {
  const res = await fetch(
    resolveDocumentFileUrl(documentPaths.fichier(doc.id)),
    { credentials: 'include' },
  );
  if (!res.ok) throw new Error('Téléchargement impossible');
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = doc.originalFilename || 'document';
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}
