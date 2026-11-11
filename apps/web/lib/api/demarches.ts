import {
  demarchePaths,
  type CreateDemarcheRequest,
  type CreateDemarcheStepRequest,
  type DemarcheDetail,
  type DemarcheSummary,
  type ReorderDemarcheStepsRequest,
  type UpdateDemarcheRequest,
  type UpdateDemarcheStepRequest,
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

export function addDemarcheStep(
  demarcheId: string,
  body: CreateDemarcheStepRequest,
): Promise<DemarcheDetail> {
  return apiFetch<DemarcheDetail>(demarchePaths.steps(demarcheId), {
    method: 'POST',
    body,
  });
}

export function updateDemarcheStep(
  demarcheId: string,
  stepId: string,
  body: UpdateDemarcheStepRequest,
): Promise<DemarcheDetail> {
  return apiFetch<DemarcheDetail>(demarchePaths.step(demarcheId, stepId), {
    method: 'PATCH',
    body,
  });
}

export function removeDemarcheStep(
  demarcheId: string,
  stepId: string,
): Promise<DemarcheDetail> {
  return apiFetch<DemarcheDetail>(demarchePaths.step(demarcheId, stepId), {
    method: 'DELETE',
  });
}

export function reorderDemarcheSteps(
  demarcheId: string,
  body: ReorderDemarcheStepsRequest,
): Promise<DemarcheDetail> {
  return apiFetch<DemarcheDetail>(demarchePaths.reorderSteps(demarcheId), {
    method: 'POST',
    body,
  });
}
