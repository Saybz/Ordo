import type { AskSource } from '@ordo/shared-types';

const RELEVANT_LINE = /^Extraits\s*:\s*(.*)$/i;
/** Consigne collée en fin de dernière ligne, sans retour à la ligne. */
const RELEVANT_SUFFIX = /\bExtraits\s*:\s*([\d,\s;]*)$/i;
const CITATION = /\[(\d+(?:\s*[,;]\s*\d+)*)\]/g;

/**
 * Une ligne `Extraits : 1, 3` dit quels passages répondent.
 * Absente : on garde tout. Présente : on retire les autres et on
 * renumérote les citations pour qu'elles suivent les cartes.
 */
export function keepRelevantExcerpts(
  answer: string,
  sources: AskSource[],
): { answer: string; sources: AskSource[] } {
  const lines = answer.replaceAll('\r\n', '\n').split('\n');
  const found = findExtraits(lines);
  if (!found) {
    return { answer: answer.trim(), sources };
  }

  const kept = parseKeptNumbers(found.raw, sources.length);
  const nextLines = [...lines];
  if (found.kind === 'line') {
    nextLines.splice(found.index, 1);
  } else {
    nextLines[found.index] = found.proseBefore;
  }

  const prose = nextLines
    .join('\n')
    .replace(CITATION, (_full, inner: string) => {
      const next = inner
        .split(/[,;]/)
        .map((part) => Number(part.trim()))
        .filter((number) => kept.includes(number))
        .map((number) => kept.indexOf(number) + 1);
      return next.length > 0 ? `[${next.join(', ')}]` : '';
    })
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/ +([.,;])/g, '$1')
    .trim();

  return {
    answer: prose,
    sources: kept.flatMap((number) => {
      const source = sources[number - 1];
      return source ? [source] : [];
    }),
  };
}

type ExtraitsHit =
  | { kind: 'line'; index: number; raw: string }
  | { kind: 'suffix'; index: number; raw: string; proseBefore: string };

/**
 * Prefère la dernière ligne entière « Extraits : ».
 * Sinon, un « Extraits : … » collé en fin de dernière ligne non vide.
 * Sinon, une ligne entière « Extraits : » plus haut dans la réponse.
 */
function findExtraits(lines: string[]): ExtraitsHit | null {
  let lastNonEmpty = -1;
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    if ((lines[index]?.trim() ?? '') !== '') {
      lastNonEmpty = index;
      break;
    }
  }
  if (lastNonEmpty === -1) return null;

  const lastLineText = lines[lastNonEmpty] ?? '';
  const lastTrimmed = lastLineText.trim();
  const lastLine = RELEVANT_LINE.exec(lastTrimmed);
  if (lastLine) {
    return { kind: 'line', index: lastNonEmpty, raw: lastLine[1] ?? '' };
  }

  const suffix = RELEVANT_SUFFIX.exec(lastTrimmed);
  if (suffix) {
    return {
      kind: 'suffix',
      index: lastNonEmpty,
      raw: suffix[1] ?? '',
      proseBefore: lastTrimmed.slice(0, suffix.index).trimEnd(),
    };
  }

  for (let index = lastNonEmpty - 1; index >= 0; index -= 1) {
    const trimmed = lines[index]?.trim() ?? '';
    const match = RELEVANT_LINE.exec(trimmed);
    if (match) {
      return { kind: 'line', index, raw: match[1] ?? '' };
    }
  }
  return null;
}

function parseKeptNumbers(raw: string, sourceCount: number): number[] {
  const seen = new Set<number>();
  const kept: number[] = [];
  for (const match of raw.matchAll(/\d+/g)) {
    const number = Number(match[0]);
    if (number < 1 || number > sourceCount || seen.has(number)) continue;
    seen.add(number);
    kept.push(number);
  }
  kept.sort((a, b) => a - b);
  return kept;
}
