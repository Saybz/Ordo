import { sanitizeComparisonFocus } from '@ordo/shared-types';

/**
 * URL de lecture ponctuelle Comparer.
 * `otherIds` : 1 à 3 Documents (hors ancre).
 * `focus` : objectif court optionnel.
 */
export function comparisonHref(
  anchorId: string,
  otherIds: readonly string[],
  focus?: string | null,
): string {
  const params = new URLSearchParams();
  for (const id of otherIds) {
    if (id && id !== anchorId) params.append('avec', id);
  }
  const cleaned = sanitizeComparisonFocus(focus);
  if (cleaned) params.set('focus', cleaned);
  const query = params.toString();
  return query
    ? `/documents/${anchorId}/comparer?${query}`
    : `/documents/${anchorId}/comparer`;
}
