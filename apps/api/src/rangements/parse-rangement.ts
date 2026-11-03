const FOLDER_LINE = /^dossier\s*\|\s*(.+)$/i;
const SENTENCE_END = /[.:!?]$/;

export const MAX_DEPTH = 3;
const MAX_SEGMENT = 60;
const MAX_WORDS = 5;

/**
 * Chemin seul (`Impôts / 2026`), ou précédé de `dossier |` ou d'un libellé et d'un seul `|`.
 * « aucun », de la prose ou plusieurs lignes sans `dossier |` : rien à proposer.
 * Un chemin vide, trop profond, ou dont un niveau ressemble à une phrase est rejeté en entier.
 */
export function parseRangement(raw: string): string[] | null {
  const trimmed = raw.trim();
  if (/^aucun\.?$/i.test(trimmed)) return null;

  const lines = trimmed
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  for (const line of lines) {
    const match = FOLDER_LINE.exec(line);
    if (match) return toSegments(match[1] ?? '');
  }

  if (lines.length !== 1) return null;
  const parts = (lines[0] ?? '').split('|');
  if (parts.length > 2) return null;
  return toSegments(parts[parts.length - 1] ?? '');
}

function toSegments(path: string): string[] | null {
  const segments = path.split('/').map(cleanSegment);
  if (segments.length > MAX_DEPTH) return null;
  const valid = segments.every(
    (segment) =>
      segment.length > 0 &&
      !segment.includes('|') &&
      !SENTENCE_END.test(segment) &&
      segment.split(' ').length <= MAX_WORDS,
  );
  return valid ? segments : null;
}

function cleanSegment(value: string): string {
  return value
    .replace(/[`*_"«»]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_SEGMENT)
    .trim();
}
