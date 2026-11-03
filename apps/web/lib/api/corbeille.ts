import {
  corbeillePaths,
  type CorbeilleItem,
  type CorbeillePurgeResponse,
  type DocumentSummary,
} from '@ordo/shared-types';
import { apiFetch } from './client';

export function listCorbeille(): Promise<CorbeilleItem[]> {
  return apiFetch<CorbeilleItem[]>(corbeillePaths.root, { method: 'GET' });
}

export function restoreDocument(id: string): Promise<DocumentSummary> {
  return apiFetch<DocumentSummary>(corbeillePaths.restore(id), {
    method: 'POST',
  });
}

/** Destruction définitive de tous les Documents en Corbeille du User. */
export function emptyCorbeille(): Promise<CorbeillePurgeResponse> {
  return apiFetch<CorbeillePurgeResponse>(corbeillePaths.vider, {
    method: 'POST',
  });
}
