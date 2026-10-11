import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AskResponse, AskSource } from '@ordo/shared-types';
import { PrismaService } from '../prisma/prisma.service';
import { ANSWER_MODEL, type AnswerModel } from './answer-model';

const MAX_SOURCES = 6;
const MAX_EXCERPT_CHARS = 600;
const HEADLINE_OPTIONS =
  'MaxFragments=1, MaxWords=60, MinWords=12, StartSel="", StopSel=""';

export const ASK_NOTHING_FOUND = "Je n'ai rien trouvé dans vos documents.";

type ExcerptRow = {
  documentId: string;
  title: string;
  page: number;
  excerpt: string | null;
};

@Injectable()
export class AskService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(ANSWER_MODEL) private readonly model: AnswerModel,
  ) {}

  async ask(ownerId: string, rawQuestion: string): Promise<AskResponse> {
    const question = rawQuestion.trim();
    const prefixQuery = toAskTerms(question);
    if (!prefixQuery) {
      throw new BadRequestException('question must contain a word');
    }

    const sources = await this.findSources(ownerId, question, prefixQuery);
    if (sources.length === 0) {
      return { answer: ASK_NOTHING_FOUND, sources: [] };
    }

    const answer = await this.model.answer(question, sources);
    return { answer, sources };
  }

  private async findSources(
    ownerId: string,
    question: string,
    prefixQuery: string,
  ): Promise<AskSource[]> {
    const rows = await this.prisma.$queryRaw<ExcerptRow[]>(Prisma.sql`
      WITH q AS (
        SELECT websearch_to_tsquery('ordo_fr', ${question})
          || to_tsquery('ordo_simple', ${prefixQuery}) AS query
      )
      SELECT d.id AS "documentId", d.title, p.page,
        ts_headline('ordo_fr', p.text, q.query, ${HEADLINE_OPTIONS}) AS excerpt
      FROM "DocumentPage" p
      JOIN "Document" d ON d.id = p."documentId"
      CROSS JOIN q
      WHERE d."ownerId" = ${ownerId}
        AND d."deletedAt" IS NULL
        AND p."searchVector" @@ q.query
      ORDER BY ts_rank(p."searchVector", q.query) DESC, p.page
      LIMIT ${MAX_SOURCES}
    `);

    return rows.map((row) => ({
      documentId: row.documentId,
      title: row.title,
      page: row.page,
      excerpt: (row.excerpt ?? '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, MAX_EXCERPT_CHARS),
    }));
  }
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
 * Mots utiles de la question, en « ou » : « quel est le préavis » cherche « préavis »,
 * pas l'obligation que « quel » figure sur la page.
 */
export function toAskTerms(question: string): string {
  const words = question.match(/[\p{L}\p{N}]+/gu) ?? [];
  const kept: string[] = [];
  for (const word of words) {
    const folded = word
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase();
    if (folded.length < 3 || ASK_STOPWORDS.has(folded)) continue;
    kept.push(`${word}:*`);
    if (kept.length === 8) break;
  }
  return kept.join(' | ');
}
