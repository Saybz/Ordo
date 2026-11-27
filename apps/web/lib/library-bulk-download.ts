import {
  fetchLibraryDocumentFile,
  LIBRARY_FILE_BATCH_MAX,
} from '@/lib/library-document-file';

export const LIBRARY_BULK_DOWNLOAD_MAX = LIBRARY_FILE_BATCH_MAX;

/** Télécharge un fichier via le proxy session (pas MinIO). */
export async function downloadLibraryDocument(doc: {
  id: string;
  originalFilename: string;
  mimeType?: string;
}): Promise<void> {
  const file = await fetchLibraryDocumentFile(doc);
  const objectUrl = URL.createObjectURL(file);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = file.name;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}
