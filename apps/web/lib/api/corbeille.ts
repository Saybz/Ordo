import {
  corbeillePaths,
  type CorbeilleItem,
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
