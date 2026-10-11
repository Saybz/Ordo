import { askPath, type AskRequest, type AskResponse } from '@ordo/shared-types';
import { apiFetch } from './client';

export function askOrdo(question: string): Promise<AskResponse> {
  const body: AskRequest = { question };
  return apiFetch<AskResponse>(askPath, { method: 'POST', body });
}
