export type AnswerSpan =
  | { kind: 'text'; text: string }
  | { kind: 'strong'; text: string }
  | { kind: 'cite'; n: number };

export type AnswerBlock =
  | { kind: 'paragraph'; spans: AnswerSpan[] }
  | { kind: 'list'; items: AnswerSpan[][] };

/** `[1]`, `[1, 3]` ; un numéro hors des passages reçus reste du texte. */
function citeSpans(text: string, sourceCount: number): AnswerSpan[] {
  const cites = /\[(\d+(?:\s*[,;]\s*\d+)*)\]/g;
  const spans: AnswerSpan[] = [];
  let last = 0;
  for (const match of text.matchAll(cites)) {
    const numbers = (match[1] ?? '').split(/[,;]/).map((n) => Number(n.trim()));
    if (!numbers.every((n) => n >= 1 && n <= sourceCount)) continue;
    const index = match.index ?? 0;
    if (index > last) {
      spans.push({ kind: 'text', text: text.slice(last, index) });
    }
    for (const n of numbers) spans.push({ kind: 'cite', n });
    last = index + match[0].length;
  }
  if (last < text.length) {
    spans.push({ kind: 'text', text: text.slice(last) });
  }
  return spans;
}

/** Gras Markdown (`**…**`, `__…__`) et citations `[n]` en segments. */
export function answerSpans(text: string, sourceCount = 0): AnswerSpan[] {
  const emphasis = /\*\*([^*]+)\*\*|__([^_]+)__/g;
  const spans: AnswerSpan[] = [];
  let last = 0;
  for (const match of text.matchAll(emphasis)) {
    const index = match.index ?? 0;
    if (index > last) {
      spans.push(...citeSpans(text.slice(last, index), sourceCount));
    }
    spans.push({ kind: 'strong', text: match[1] ?? match[2] ?? '' });
    last = index + match[0].length;
  }
  if (last < text.length) {
    spans.push(...citeSpans(text.slice(last), sourceCount));
  }
  return spans;
}

const bullet = /^(?:[-*]|\d+\.)\s+(.+)$/;

/**
 * Découpe une réponse de modèle en paragraphes et listes.
 * Les astérisques de gras ne sont plus affichés tels quels.
 */
export function answerBlocks(answer: string, sourceCount = 0): AnswerBlock[] {
  const blocks: AnswerBlock[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];

  const flushParagraph = () => {
    const text = paragraph.join(' ').replace(/\s+/g, ' ').trim();
    paragraph = [];
    if (text) {
      blocks.push({ kind: 'paragraph', spans: answerSpans(text, sourceCount) });
    }
  };

  const flushList = () => {
    if (list.length > 0) {
      blocks.push({
        kind: 'list',
        items: list.map((item) => answerSpans(item, sourceCount)),
      });
    }
    list = [];
  };

  for (const raw of answer.replaceAll('\r\n', '\n').split('\n')) {
    const line = raw.trim();
    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }
    const item = bullet.exec(line);
    if (item && !line.startsWith('**')) {
      flushParagraph();
      list.push(item[1] ?? '');
      continue;
    }
    flushList();
    paragraph.push(line);
  }
  flushParagraph();
  flushList();
  return blocks;
}
