import {
  outilsPaths,
  type CompresserDocumentRequest,
  type OutilDocumentResult,
  type SignerDocumentRequest,
} from '@ordo/shared-types';
import { apiFetch } from './client';

export function signerDocument(
  body: SignerDocumentRequest,
): Promise<OutilDocumentResult> {
  return apiFetch<OutilDocumentResult>(outilsPaths.signer, {
    method: 'POST',
    body,
  });
}

export function compresserDocument(
  body: CompresserDocumentRequest,
): Promise<OutilDocumentResult> {
  return apiFetch<OutilDocumentResult>(outilsPaths.compresser, {
    method: 'POST',
    body,
  });
}
