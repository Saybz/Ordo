import {
  documentPaths,
  type DocumentDownloadResponse,
  type DocumentSummary,
  type UpdateDocumentRequest,
} from '@ordo/shared-types';
import { apiFetch } from './client';

export function listDocuments(): Promise<DocumentSummary[]> {
  return apiFetch<DocumentSummary[]>(documentPaths.root, { method: 'GET' });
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

export function downloadDocument(
  id: string,
): Promise<DocumentDownloadResponse> {
  return apiFetch<DocumentDownloadResponse>(documentPaths.download(id), {
    method: 'GET',
  });
}

export function uploadDocument(
  file: File,
  title?: string,
): Promise<DocumentSummary> {
  const formData = new FormData();
  formData.append('file', file);
  if (title) formData.append('title', title);
  return apiFetch<DocumentSummary>(documentPaths.root, {
    method: 'POST',
    formData,
  });
}
