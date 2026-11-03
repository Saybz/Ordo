import {
  askActionPaths,
  askPath,
  type AskConfirmRequest,
  type AskConfirmResponse,
  type AskContext,
  type AskProposeRequest,
  type AskProposeResponse,
  type AskRequest,
  type AskResponse,
} from '@ordo/shared-types';
import { apiFetch } from './client';

export function askOrdo(question: string): Promise<AskResponse> {
  const body: AskRequest = { question };
  return apiFetch<AskResponse>(askPath, { method: 'POST', body });
}

/** Classe question → réponse citée, action à confirmer, ou clarification. */
export function proposeAsk(
  question: string,
  context?: AskContext,
): Promise<AskProposeResponse> {
  const body: AskProposeRequest = context
    ? { question, context }
    : { question };
  return apiFetch<AskProposeResponse>(askActionPaths.propose, {
    method: 'POST',
    body,
  });
}

export function confirmAsk(
  body: AskConfirmRequest,
): Promise<AskConfirmResponse> {
  return apiFetch<AskConfirmResponse>(askActionPaths.confirm, {
    method: 'POST',
    body,
  });
}
