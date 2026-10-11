import {
  documentPaths,
  type CopyDocumentRequest,
  type DocumentDownloadResponse,
  type DocumentListLocation,
  type DocumentSearchResult,
  type DocumentSummary,
  type UpdateDocumentRequest,
} from '@ordo/shared-types';
import { apiFetch } from './client';

/** Sans `location` : tous les Documents (Favoris, Accueil). `root` : racine « Mes documents ». */
export function listDocuments(options?: {
  location?: DocumentListLocation;
}): Promise<DocumentSummary[]> {
  const path = options?.location
    ? `${documentPaths.root}?location=${options.location}`
    : documentPaths.root;
  return apiFetch<DocumentSummary[]>(path, { method: 'GET' });
}

export function copyDocument(
  id: string,
  body: CopyDocumentRequest,
): Promise<DocumentSummary> {
  return apiFetch<DocumentSummary>(documentPaths.copy(id), {
    method: 'POST',
    body,
  });
}

/** Toute la bibliothèque du User : texte lu, titre, nom de fichier. */
export function searchDocuments(
  q: string,
  signal?: AbortSignal,
): Promise<DocumentSearchResult[]> {
  return apiFetch<DocumentSearchResult[]>(
    `${documentPaths.recherche}?q=${encodeURIComponent(q)}`,
    { method: 'GET', signal },
  );
}

export function listNonLus(): Promise<DocumentSummary[]> {
  return apiFetch<DocumentSummary[]>(documentPaths.nonLus, { method: 'GET' });
}

/** Ouvre la fiche : retire le Document de « Non lus ». */
export function markDocumentOpened(id: string): Promise<DocumentSummary> {
  return apiFetch<DocumentSummary>(documentPaths.ouvert(id), {
    method: 'POST',
  });
}

/** Relance la lecture d'un Document encore Illisible. */
export function rereadDocument(id: string): Promise<DocumentSummary> {
  return apiFetch<DocumentSummary>(documentPaths.relire(id), {
    method: 'POST',
  });
}

export function listAVerifier(): Promise<DocumentSummary[]> {
  return apiFetch<DocumentSummary[]>(documentPaths.aVerifier, {
    method: 'GET',
  });
}

export function getDocument(id: string): Promise<DocumentSummary> {
  return apiFetch<DocumentSummary>(documentPaths.byId(id), { method: 'GET' });
}

export function updateDocument(
  id: string,
  body: UpdateDocumentRequest,
): Promise<DocumentSummary> {
  return apiFetch<DocumentSummary>(documentPaths.byId(id), {
    method: 'PATCH',
    body,
  });
}

/** Met le Document en Corbeille (restaurable 30 jours). */
export function deleteDocument(id: string): Promise<void> {
  return apiFetch<void>(documentPaths.byId(id), { method: 'DELETE' });
}

export function downloadDocument(
  id: string,
): Promise<DocumentDownloadResponse> {
  return apiFetch<DocumentDownloadResponse>(documentPaths.download(id), {
    method: 'GET',
  });
}

export function uploadDocument(
  file: File,
  options?: { title?: string; folderId?: string },
): Promise<DocumentSummary> {
  const formData = new FormData();
  formData.append('file', file);
  if (options?.title) formData.append('title', options.title);
  if (options?.folderId) formData.append('folderId', options.folderId);
  return apiFetch<DocumentSummary>(documentPaths.root, {
    method: 'POST',
    formData,
  });
}
