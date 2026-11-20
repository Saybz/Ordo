import {
  signaturePaths,
  type SignatureDownloadResponse,
  type SignatureSummary,
  type UpdateSignatureRequest,
} from '@ordo/shared-types';
import { apiFetch } from './client';

export function listSignatures(): Promise<SignatureSummary[]> {
  return apiFetch<SignatureSummary[]>(signaturePaths.root, { method: 'GET' });
}

export function createSignature(
  file: File,
  label?: string,
): Promise<SignatureSummary> {
  const formData = new FormData();
  formData.append('file', file);
  if (label?.trim()) formData.append('label', label.trim());
  return apiFetch<SignatureSummary>(signaturePaths.root, {
    method: 'POST',
    formData,
  });
}

export function updateSignature(
  id: string,
  body: UpdateSignatureRequest,
): Promise<SignatureSummary> {
  return apiFetch<SignatureSummary>(signaturePaths.byId(id), {
    method: 'PATCH',
    body,
  });
}

export function deleteSignature(id: string): Promise<void> {
  return apiFetch<void>(signaturePaths.byId(id), { method: 'DELETE' });
}

export function downloadSignature(
  id: string,
): Promise<SignatureDownloadResponse> {
  return apiFetch<SignatureDownloadResponse>(signaturePaths.download(id), {
    method: 'GET',
  });
}
