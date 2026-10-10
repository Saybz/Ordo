import type { ReadingStatus } from '@ordo/shared-types';

/** Libellés UI — « Prêt » n’a pas de pastille. */
export function readingStatusLabel(status: ReadingStatus): string | null {
  if (status === 'en_analyse') return 'En analyse';
  if (status === 'illisible') return 'Illisible';
  return null;
}

export function readingStatusTone(
  status: ReadingStatus,
): 'ai' | 'error' | null {
  if (status === 'en_analyse') return 'ai';
  if (status === 'illisible') return 'error';
  return null;
}
