import {
  askHighlightMarks,
  askQuestionLength,
  type AskContext,
  type AskSource,
} from '@ordo/shared-types';

export type AskPassage = { n: number; page: number; excerpt: string };

export type AskSourceGroup = {
  documentId: string;
  title: string;
  location: string | null;
  passages: AskPassage[];
};

/**
 * Une carte par Document. Les numéros restent ceux envoyés au modèle,
 * pour que `[3]` dans la réponse désigne toujours le même passage.
 */
export function groupSourcesByDocument(sources: AskSource[]): AskSourceGroup[] {
  const groups = new Map<string, AskSourceGroup>();
  sources.forEach((source, index) => {
    const passage = {
      n: index + 1,
      page: source.page,
      excerpt: source.excerpt,
    };
    const group = groups.get(source.documentId);
    if (group) {
      group.passages.push(passage);
      return;
    }
    groups.set(source.documentId, {
      documentId: source.documentId,
      title: source.title,
      location: source.location,
      passages: [passage],
    });
  });
  return [...groups.values()];
}

export type ExcerptPart = { text: string; hit: boolean };

/** Découpe l'extrait autour des mots trouvés, sans jamais interpréter de HTML. */
export function excerptParts(excerpt: string): ExcerptPart[] {
  const { start, end } = askHighlightMarks;
  const parts: ExcerptPart[] = [];
  let rest = excerpt;
  while (rest.length > 0) {
    const open = rest.indexOf(start);
    if (open === -1) {
      parts.push({ text: rest.replaceAll(end, ''), hit: false });
      break;
    }
    if (open > 0) {
      parts.push({ text: rest.slice(0, open).replaceAll(end, ''), hit: false });
    }
    const close = rest.indexOf(end, open + 1);
    const stop = close === -1 ? rest.length : close;
    const hit = rest.slice(open + 1, stop).replaceAll(start, '');
    if (hit) parts.push({ text: hit, hit: true });
    rest = close === -1 ? '' : rest.slice(close + 1);
  }
  return focusFirstHit(parts.filter((part) => part.text.length > 0));
}

const LEAD_CHARS = 40;

/** L'extrait est coupé à deux lignes : il commence peu avant le premier mot trouvé. */
function focusFirstHit(parts: ExcerptPart[]): ExcerptPart[] {
  const first = parts[0];
  if (
    !first ||
    first.hit ||
    parts.length < 2 ||
    first.text.length <= LEAD_CHARS
  ) {
    return parts;
  }
  const tail = first.text.slice(-LEAD_CHARS);
  const space = tail.indexOf(' ');
  const lead = space === -1 ? tail : tail.slice(space + 1);
  return [{ text: `…${lead}`, hit: false }, ...parts.slice(1)];
}

/** Lien vers `/demander`, ou `null` si la question est trop courte. */
export function askHref(question: string, context?: AskContext): string | null {
  const trimmed = question.trim();
  if (trimmed.length < askQuestionLength.min) return null;
  const parts = [
    `q=${encodeURIComponent(trimmed.slice(0, askQuestionLength.max))}`,
  ];
  if (context?.documentId) {
    parts.push(`doc=${encodeURIComponent(context.documentId)}`);
  }
  if (context?.folderId) {
    parts.push(`folder=${encodeURIComponent(context.folderId)}`);
  }
  if (context?.demarcheId) {
    parts.push(`demarche=${encodeURIComponent(context.demarcheId)}`);
  }
  return `/demander?${parts.join('&')}`;
}
