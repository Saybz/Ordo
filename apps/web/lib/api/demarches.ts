import {
  demarchePaths,
  type CreateDemarcheRequest,
  type DemarcheDetail,
  type DemarcheSummary,
  type UpdateDemarcheRequest,
} from '@ordo/shared-types';
import { apiFetch } from './client';

export function listDemarches(): Promise<DemarcheSummary[]> {
  return apiFetch<DemarcheSummary[]>(demarchePaths.root, { method: 'GET' });
}

export function getDemarche(id: string): Promise<DemarcheDetail> {
  return apiFetch<DemarcheDetail>(demarchePaths.byId(id), { method: 'GET' });
}

export function createDemarche(
  body: CreateDemarcheRequest,
): Promise<DemarcheSummary> {
  return apiFetch<DemarcheSummary>(demarchePaths.root, {
    method: 'POST',
    body,
  });
}

export function updateDemarche(
  id: string,
  body: UpdateDemarcheRequest,
): Promise<DemarcheSummary> {
  return apiFetch<DemarcheSummary>(demarchePaths.byId(id), {
    method: 'PATCH',
    body,
  });
}

export function deleteDemarche(id: string): Promise<void> {
  return apiFetch<void>(demarchePaths.byId(id), { method: 'DELETE' });
}

export function addDemarcheDocument(
  demarcheId: string,
  documentId: string,
): Promise<DemarcheDetail> {
  return apiFetch<DemarcheDetail>(demarchePaths.documents(demarcheId), {
    method: 'POST',
    body: { documentId },
  });
}

export function removeDemarcheDocument(
  demarcheId: string,
  documentId: string,
): Promise<DemarcheDetail> {
  return apiFetch<DemarcheDetail>(
    demarchePaths.document(demarcheId, documentId),
    { method: 'DELETE' },
  );
}
