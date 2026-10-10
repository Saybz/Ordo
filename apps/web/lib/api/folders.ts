import {
  folderPaths,
  type CreateFolderRequest,
  type FolderDetail,
  type FolderSummary,
  type UpdateFolderRequest,
} from '@ordo/shared-types';
import { apiFetch } from './client';

export function listFolders(): Promise<FolderSummary[]> {
  return apiFetch<FolderSummary[]>(folderPaths.root, { method: 'GET' });
}

export function getFolder(id: string): Promise<FolderDetail> {
  return apiFetch<FolderDetail>(folderPaths.byId(id), { method: 'GET' });
}

export function createFolder(
  body: CreateFolderRequest,
): Promise<FolderSummary> {
  return apiFetch<FolderSummary>(folderPaths.root, {
    method: 'POST',
    body,
  });
}

export function updateFolder(
  id: string,
  body: UpdateFolderRequest,
): Promise<FolderSummary> {
  return apiFetch<FolderSummary>(folderPaths.byId(id), {
    method: 'PATCH',
    body,
  });
}

export function deleteFolder(id: string): Promise<void> {
  return apiFetch<void>(folderPaths.byId(id), { method: 'DELETE' });
}
