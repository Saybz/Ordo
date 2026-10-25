import {
  BadGatewayException,
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  askHighlightMarks,
  type AskResponse,
  type AskSource,
} from '@ordo/shared-types';
import { PageEmbeddingsService } from '../embeddings/page-embeddings.service';
import { PrismaService } from '../prisma/prisma.service';
import { ANSWER_MODEL, type AnswerModel } from './answer-model';
import { keepRelevantExcerpts } from './relevant-excerpts';

const MAX_SOURCES = 6;
const MAX_EXCERPT_CHARS = 400;
/** Sur une fiche ouverte : assez de texte pour répondre au contenu (pas seulement le début). */
const SCOPED_EXCERPT_CHARS = 2000;
/** Au-delà, la page n'est pas assez proche : on ne force pas six voisins pour « gazoduc ». */
const MAX_EMBEDDING_DISTANCE = 0.5;
const HEADLINE_OPTIONS = `MaxFragments=1, MaxWords=25, MinWords=8, StartSel="${askHighlightMarks.start}", StopSel="${askHighlightMarks.end}"`;

export const ASK_NOTHING_FOUND = "Je n'ai rien trouvé dans vos documents.";

type ExcerptRow = {
  documentId: string;
  title: string;
  location: string | null;
  page: number;
  excerpt: string | null;
};

@Injectable()
export class AskService {
  private readonly logger = new Logger(AskService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(ANSWER_MODEL) private readonly model: AnswerModel,
    @Optional()
    @Inject(PageEmbeddingsService)
    private readonly embeddings: PageEmbeddingsService | null = null,
  ) {}

  async ask(
    ownerId: string,
    rawQuestion: string,
    options?: { documentId?: string },
  ): Promise<AskResponse> {
    const question = rawQuestion.trim();
    const documentId = options?.documentId?.trim() || undefined;
    const prefixQuery = toAskTerms(question);
    if (!prefixQuery && !documentId) {
      throw new BadRequestException('question must contain a word');
    }

    let sources: AskSource[];
    if (documentId) {
      // Fiche ouverte : pages du Document, extraits longs (le headline 400 car.
      // coupe souvent la section utile — expérience, agence, etc.).
      sources = await this.findDocumentPages(
        ownerId,
        documentId,
        SCOPED_EXCERPT_CHARS,
      );
      if (prefixQuery && sources.length > 1) {
        const ranked = await this.findSources(
          ownerId,
          question,
          prefixQuery,
          documentId,
        );
        if (ranked.length > 0) {
          const order = new Map(ranked.map((s, i) => [s.page, i]));
          sources = [...sources].sort(
            (a, b) => (order.get(a.page) ?? 99) - (order.get(b.page) ?? 99),
          );
        }
      }
    } else {
      const byWords = prefixQuery
        ? await this.findSources(ownerId, question, prefixQuery)
        : [];
      sources =
        byWords.length > 0
          ? byWords
          : await this.findByMeaning(ownerId, question);
    }
    if (sources.length === 0) {
      return { answer: ASK_NOTHING_FOUND, sources: [] };
    }

    const forModel = sources.map((source) => ({
      ...source,
      excerpt: stripHighlights(source.excerpt),
    }));
    try {
      const answer = await this.model.answer(question, forModel);
      return keepRelevantExcerpts(answer, sources);
    } catch (error) {
      if (
        error instanceof BadGatewayException ||
        error instanceof ServiceUnavailableException
      ) {
        this.logger.warn(`Ask model unavailable: ${error.constructor.name}`);
        return { answer: null, sources };
      }
      throw error;
    }
  }

  private async findSources(
    ownerId: string,
    question: string,
    prefixQuery: string,
    documentId?: string,
  ): Promise<AskSource[]> {
    // L'extrait est calculé deux fois : `ordo_fr` réduit « préavis » à « préavi »,
    // que le préfixe `préavis:*` ne surligne pas ; `ordo_simple` garde le mot entier.
    const scope = documentId
      ? Prisma.sql`AND d.id = ${documentId}`
      : Prisma.empty;
    const rows = await this.prisma.$queryRaw<ExcerptRow[]>(Prisma.sql`
      WITH RECURSIVE q AS (
        SELECT websearch_to_tsquery('ordo_fr', ${question}) AS fr,
          to_tsquery('ordo_simple', ${prefixQuery}) AS simple
      ),
      hits AS (
        SELECT d.id AS "documentId", d.title, d."folderId", p.page, p.text,
          ts_rank(p."searchVector", q.fr || q.simple) AS rank
        FROM "DocumentPage" p
        JOIN "Document" d ON d.id = p."documentId"
        CROSS JOIN q
        WHERE d."ownerId" = ${ownerId}
          AND d."deletedAt" IS NULL
          AND p."searchVector" @@ (q.fr || q.simple)
          ${scope}
        ORDER BY rank DESC, p.page
        LIMIT ${MAX_SOURCES}
      ),
      excerpts AS (
        SELECT h.*,
          ts_headline('ordo_simple', h.text, q.simple, ${HEADLINE_OPTIONS}) AS by_word,
          ts_headline('ordo_fr', h.text, q.fr || q.simple, ${HEADLINE_OPTIONS}) AS by_stem
        FROM hits h CROSS JOIN q
      ),
      path AS (
        SELECT h."documentId", f."parentId", f.name::text AS location, 1 AS depth
        FROM hits h
        JOIN "Folder" f ON f.id = h."folderId" AND f."ownerId" = ${ownerId}
        UNION ALL
        SELECT path."documentId", f."parentId", f.name || ' / ' || path.location, path.depth + 1
        FROM path
        JOIN "Folder" f ON f.id = path."parentId" AND f."ownerId" = ${ownerId}
        WHERE path.depth < 20
      )
      SELECT e."documentId", e.title, e.page,
        CASE WHEN strpos(e.by_word, ${askHighlightMarks.start}) > 0
          THEN e.by_word ELSE e.by_stem END AS excerpt,
        (SELECT location FROM path
          WHERE path."documentId" = e."documentId" AND path."parentId" IS NULL
          LIMIT 1) AS location
      FROM excerpts e
      ORDER BY e.rank DESC, e.page
    `);

    return rows.map((row) => this.toSource(row));
  }

  /**
   * Secours quand aucun mot de la question n'est sur une page.
   * Le modèle ne voit que ces voisines, six au plus, puis filtre avec « Extraits : ».
   */
  private async findByMeaning(
    ownerId: string,
    question: string,
    documentId?: string,
  ): Promise<AskSource[]> {
    if (!this.embeddings) return [];
    try {
      await this.embeddings.embedMissing(ownerId);
      const vector = await this.embeddings.embedQuery(question);
      if (!vector) return [];
      return await this.findNearest(ownerId, vector, documentId);
    } catch (error) {
      this.logger.warn(
        `Ask embeddings unavailable: ${error instanceof Error ? error.constructor.name : 'Error'}`,
      );
      return [];
    }
  }

  private async findNearest(
    ownerId: string,
    vector: string,
    documentId?: string,
  ): Promise<AskSource[]> {
    const scope = documentId
      ? Prisma.sql`AND d.id = ${documentId}`
      : Prisma.empty;
    // `left(..., 400)` : constante du code. WITH RECURSIVE obligatoire pour folder_path.
    const rows = await this.prisma.$queryRaw<ExcerptRow[]>(Prisma.sql`
      WITH RECURSIVE hits AS (
        SELECT d.id AS "documentId", d.title, d."folderId", p.page,
          left(p.text, 400) AS excerpt,
          p.embedding <=> ${vector}::vector AS distance
        FROM "DocumentPage" p
        JOIN "Document" d ON d.id = p."documentId"
        WHERE d."ownerId" = ${ownerId}
          AND d."deletedAt" IS NULL
          AND p.embedding IS NOT NULL
          AND (p.embedding <=> ${vector}::vector) < ${MAX_EMBEDDING_DISTANCE}
          ${scope}
        ORDER BY distance, p.page
        LIMIT ${MAX_SOURCES}
      ),
      folder_path AS (
        SELECT h."documentId", f."parentId", f.name::text AS location, 1 AS depth
        FROM hits h
        JOIN "Folder" f ON f.id = h."folderId" AND f."ownerId" = ${ownerId}
        UNION ALL
        SELECT folder_path."documentId", f."parentId",
          f.name || ' / ' || folder_path.location, folder_path.depth + 1
        FROM folder_path
        JOIN "Folder" f ON f.id = folder_path."parentId" AND f."ownerId" = ${ownerId}
        WHERE folder_path.depth < 20
      )
      SELECT h."documentId", h.title, h.page, h.excerpt,
        (SELECT location FROM folder_path
          WHERE folder_path."documentId" = h."documentId"
            AND folder_path."parentId" IS NULL
          LIMIT 1) AS location
      FROM hits h
      ORDER BY h.distance, h.page
    `);
    return rows.map((row) => this.toSource(row));
  }

  /**
   * Pages du Document ouvert, pour répondre au contenu de la fiche.
   * `maxChars` plus large qu’un headline de recherche bibliothèque.
   */
  private async findDocumentPages(
    ownerId: string,
    documentId: string,
    maxChars: number = SCOPED_EXCERPT_CHARS,
  ): Promise<AskSource[]> {
    const rows = await this.prisma.$queryRaw<ExcerptRow[]>(Prisma.sql`
      WITH RECURSIVE hits AS (
        SELECT d.id AS "documentId", d.title, d."folderId", p.page,
          left(p.text, ${maxChars}::int) AS excerpt
        FROM "DocumentPage" p
        JOIN "Document" d ON d.id = p."documentId"
        WHERE d."ownerId" = ${ownerId}
          AND d."deletedAt" IS NULL
          AND d.id = ${documentId}
          AND length(trim(p.text)) > 0
        ORDER BY p.page
        LIMIT ${MAX_SOURCES}
      ),
      folder_path AS (
        SELECT h."documentId", f."parentId", f.name::text AS location, 1 AS depth
        FROM hits h
        JOIN "Folder" f ON f.id = h."folderId" AND f."ownerId" = ${ownerId}
        UNION ALL
        SELECT folder_path."documentId", f."parentId",
          f.name || ' / ' || folder_path.location, folder_path.depth + 1
        FROM folder_path
        JOIN "Folder" f ON f.id = folder_path."parentId" AND f."ownerId" = ${ownerId}
        WHERE folder_path.depth < 20
      )
      SELECT h."documentId", h.title, h.page, h.excerpt,
        (SELECT location FROM folder_path
          WHERE folder_path."documentId" = h."documentId"
            AND folder_path."parentId" IS NULL
          LIMIT 1) AS location
      FROM hits h
      ORDER BY h.page
    `);
    return rows.map((row) => this.toSource(row, maxChars));
  }

  private toSource(row: ExcerptRow, maxChars = MAX_EXCERPT_CHARS): AskSource {
    return {
      documentId: row.documentId,
      title: row.title,
      location: row.location,
      page: row.page,
      excerpt: (row.excerpt ?? '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, maxChars),
    };
  }
}

export function stripHighlights(excerpt: string): string {
  return excerpt
    .replaceAll(askHighlightMarks.start, '')
    .replaceAll(askHighlightMarks.end, '');
}

const ASK_STOPWORDS = new Set([
  'les',
  'des',
  'une',
  'est',
  'sont',
  'dans',
  'pour',
  'avec',
  'sur',
  'par',
  'que',
  'qui',
  'quoi',
  'quel',
  'quelle',
  'quels',
  'quelles',
  'comment',
  'quand',
  'pourquoi',
  'mon',
  'mes',
  'cette',
  'ces',
  'aux',
  'pas',
  'plus',
]);

/**
 * « documents médicaux » ne doit pas retrouver chaque page qui contient « document ».
 * Ces mots ne comptent que si la question n'a rien de plus précis.
 */
const ASK_GENERIC_WORDS = new Set([
  'document',
  'documents',
  'fichier',
  'fichiers',
  'papier',
  'papiers',
]);

/**
 * Le texte lu dit souvent « maladie » ou « ordonnance », pas « médical ».
 * Sans embeddings, ces équivalents restent lexicaux et bornés.
 */
const ASK_RELATED_WORDS: Record<string, readonly string[]> = {
  medical: ['maladie', 'sante', 'ordonnance', 'pharmacie', 'bilan'],
  medicaux: ['maladie', 'sante', 'ordonnance', 'pharmacie', 'bilan'],
  medecin: ['maladie', 'sante', 'ordonnance', 'pharmacie', 'bilan'],
  medecins: ['maladie', 'sante', 'ordonnance', 'pharmacie', 'bilan'],
  sante: ['maladie', 'ordonnance', 'pharmacie', 'bilan'],
};

function foldWord(word: string): string {
  return word
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/**
 * Mots utiles de la question, en « ou » : « quel est le préavis » cherche « préavis »,
 * pas l'obligation que « quel » figure sur la page.
 */
export function toAskTerms(question: string): string {
  const words = question.match(/[\p{L}\p{N}]+/gu) ?? [];
  const specific: string[] = [];
  const generic: string[] = [];
  for (const word of words) {
    const folded = foldWord(word);
    if (folded.length < 3 || ASK_STOPWORDS.has(folded)) continue;
    if (ASK_GENERIC_WORDS.has(folded)) {
      generic.push(word);
      continue;
    }
    specific.push(word);
    if (specific.length === 8) break;
  }

  const chosen = specific.length > 0 ? specific : generic.slice(0, 8);
  const terms: string[] = [];
  const seen = new Set<string>();
  const push = (term: string) => {
    const key = foldWord(term);
    if (seen.has(key)) return;
    seen.add(key);
    terms.push(`${term}:*`);
  };
  for (const word of chosen) {
    push(singularPrefix(word));
    for (const related of ASK_RELATED_WORDS[foldWord(word)] ?? [])
      push(related);
  }
  return terms.join(' | ');
}

/** « loyers » cherche `loyer:*`, qui couvre aussi « loyer » écrit sur la page. */
function singularPrefix(word: string): string {
  return word.length >= 5 && /s$/i.test(word) ? word.slice(0, -1) : word;
}
