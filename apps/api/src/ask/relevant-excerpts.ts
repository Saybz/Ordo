import type { AskSource } from '@ordo/shared-types';

const RELEVANT_LINE = /^Extraits\s*:\s*(.*)$/i;
const CITATION = /\[(\d+(?:\s*[,;]\s*\d+)*)\]/g;

/**
 * La dernière ligne `Extraits : 1, 3` dit quels passages répondent.
 * Absente : on garde tout. Présente : on retire les autres et on
 * renumérote les citations pour qu'elles suivent les cartes.
 */
export function keepRelevantExcerpts(
  answer: string,
  sources: AskSource[],
): { answer: string; sources: AskSource[] } {
  const lines = answer.replaceAll('\r\n', '\n').split('\n');
  let lineIndex = -1;
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    if (lines[index]?.trim() === '') continue;
    if (RELEVANT_LINE.test(lines[index]?.trim() ?? '')) lineIndex = index;
    break;
  }
  if (lineIndex === -1) {
    return { answer: answer.trim(), sources };
  }

  const match = RELEVANT_LINE.exec(lines[lineIndex]?.trim() ?? '');
  const kept = parseKeptNumbers(match?.[1] ?? '', sources.length);
  const prose = lines
    .filter((_, index) => index !== lineIndex)
    .join('\n')
    .replace(CITATION, (full, inner: string) => {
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
    sources: kept.map((number) => sources[number - 1]!),
  };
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
