import {
  folderPaths,
  type FolderDetail,
  type FolderSummary,
} from '@ordo/shared-types';
import { apiFetch } from './client';

export function listFolders(): Promise<FolderSummary[]> {
  return apiFetch<FolderSummary[]>(folderPaths.root, { method: 'GET' });
}

export function getFolder(id: string): Promise<FolderDetail> {
  return apiFetch<FolderDetail>(folderPaths.byId(id), { method: 'GET' });
}
