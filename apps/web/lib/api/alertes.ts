import { alertePaths, type AlerteSummary } from '@ordo/shared-types';
import { apiFetch } from './client';

export function listOpenAlertes(): Promise<AlerteSummary[]> {
  return apiFetch<AlerteSummary[]>(alertePaths.root, { method: 'GET' });
}

export function dismissAlerte(id: string): Promise<AlerteSummary> {
  return apiFetch<AlerteSummary>(alertePaths.dismiss(id), { method: 'POST' });
}
