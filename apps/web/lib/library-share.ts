import {
  fetchLibraryDocumentFile,
  LIBRARY_FILE_BATCH_MAX,
} from '@/lib/library-document-file';

export { LIBRARY_FILE_BATCH_MAX as LIBRARY_SHARE_MAX };

type ShareDoc = {
  id: string;
  title: string;
  originalFilename: string;
  mimeType?: string;
};

export type LibraryShareResult =
  'shared' | 'cancelled' | 'unsupported' | 'too_many';

/** True si la feuille système accepte des fichiers (iOS PWA, Android, etc.). */
export function canShareFiles(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (typeof navigator.share !== 'function') return false;
  if (typeof navigator.canShare !== 'function') return false;
  try {
    const probe = new File(['x'], 'ordo.txt', { type: 'text/plain' });
    return navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

/**
 * Ouvre la feuille de partage système avec un ou plusieurs Documents.
 * Les fichiers passent par le proxy session (même chemin que Télécharger).
 */
export async function shareLibraryDocuments(
  docs: ShareDoc[],
): Promise<LibraryShareResult> {
  if (docs.length === 0) return 'cancelled';
  if (docs.length > LIBRARY_FILE_BATCH_MAX) return 'too_many';
  if (!canShareFiles()) return 'unsupported';

  const files: File[] = [];
  for (const doc of docs) {
    files.push(await fetchLibraryDocumentFile(doc));
  }

  if (!navigator.canShare({ files })) return 'unsupported';

  try {
    await navigator.share({
      files,
      title: docs.length === 1 ? docs[0]!.title : `${docs.length} documents`,
    });
    return 'shared';
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return 'cancelled';
    }
    throw err;
  }
}
