import {
  comparisonPaths,
  type ComparisonProposalsResponse,
  type EcarterComparisonProposalRequest,
} from '@ordo/shared-types';
import { apiFetch } from './client';

export function listComparisonProposals(options?: {
  demarcheId?: string;
}): Promise<ComparisonProposalsResponse> {
  const q = options?.demarcheId
    ? `?demarcheId=${encodeURIComponent(options.demarcheId)}`
    : '';
  return apiFetch<ComparisonProposalsResponse>(
    `${comparisonPaths.proposals}${q}`,
    { method: 'GET' },
  );
}

export function ecarterComparisonProposal(
  body: EcarterComparisonProposalRequest,
): Promise<void> {
  return apiFetch<void>(comparisonPaths.ecarter, { method: 'POST', body });
}
