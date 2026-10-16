import {
  documentSearchQueryLength,
  type FolderSummary,
} from '@ordo/shared-types';

/** Terme envoyé à l'API, ou null si la saisie reste un filtre local (trop courte). */
export function serverSearchTerm(query: string): string | null {
  const term = query.trim();
  if (term.length < documentSearchQueryLength.min) return null;
  return term.slice(0, documentSearchQueryLength.max);
}

/** Folders de toute l'arborescence dont le nom contient la saisie (sans tenir compte des accents). */
export function foldersMatching(
  folders: FolderSummary[],
  term: string,
): FolderSummary[] {
  const needle = fold(term);
  return folders.filter((f) => fold(f.name).includes(needle));
}

function fold(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}
