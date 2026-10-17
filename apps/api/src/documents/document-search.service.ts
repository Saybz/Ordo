import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  Optional,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type {
  DocumentSearchPage,
  DocumentSearchResult,
} from '@ordo/shared-types';
import { PageEmbeddingsService } from '../embeddings/page-embeddings.service';
import { PrismaService } from '../prisma/prisma.service';
import { rangementMark, toDocumentSummary } from './document-summary';

const MAX_RESULTS = 50;
/** Même seuil que « Demander à Ordo » : au-delà, la page n'est pas assez proche. */
const MAX_EMBEDDING_DISTANCE = 0.5;
const MAX_PAGES_PER_DOCUMENT = 3;
const MAX_QUERY_WORDS = 10;
const HEADLINE_OPTIONS =
  'MaxFragments=1, MaxWords=20, MinWords=8, StartSel="", StopSel=""';

/** Une ligne SQL : une page trouvée (`page` non null) ou un titre / nom de fichier trouvé. */
type SearchRow = {
  documentId: string;
  page: number | null;
  excerpt: string | null;
  rank: number;
};

@Injectable()
export class DocumentSearchService {
  private readonly logger = new Logger(DocumentSearchService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Optional()
    @Inject(PageEmbeddingsService)
    private readonly embeddings: PageEmbeddingsService | null = null,
  ) {}

  /** Documents actifs du User dont le texte lu, le titre ou le nom de fichier correspond. */
  async search(
    ownerId: string,
    rawQuery: string,
  ): Promise<DocumentSearchResult[]> {
    const query = rawQuery.trim();
    const prefixQuery = toPrefixQuery(query);
    if (!prefixQuery) {
      throw new BadRequestException('q must contain a word');
    }

    const lexical = await this.prisma.$queryRaw<SearchRow[]>(
      searchSql(ownerId, query, prefixQuery),
    );
    const byMeaning = lexical.length === 0;
    const rows = byMeaning ? await this.findByMeaning(ownerId, query) : lexical;
    const ranked = rankDocuments(rows).slice(0, MAX_RESULTS);
    if (ranked.length === 0) {
      return [];
    }

    const documents = await this.prisma.document.findMany({
      where: {
        id: { in: ranked.map((r) => r.documentId) },
        ownerId,
        deletedAt: null,
      },
      include: rangementMark,
    });
    const byId = new Map(documents.map((d) => [d.id, d]));
    return ranked.flatMap((r) => {
      const document = byId.get(r.documentId);
      if (!document) return [];
      return [
        {
          ...toDocumentSummary(document),
          pages: r.pages,
          ...(byMeaning ? { byMeaning: true as const } : {}),
        },
      ];
    });
  }

  /**
   * Secours quand aucun mot n'est dans le titre, le nom de fichier ou le texte.
   * Pas de modèle : le seuil de distance est le seul filtre.
   */
  private async findByMeaning(
    ownerId: string,
    query: string,
  ): Promise<SearchRow[]> {
    if (!this.embeddings) return [];
    try {
      await this.embeddings.embedMissing(ownerId);
      const vector = await this.embeddings.embedQuery(query);
      if (!vector) return [];
      return await this.prisma.$queryRaw<SearchRow[]>(Prisma.sql`
        SELECT h."documentId", h.page, h.excerpt, h.rank
        FROM (
          SELECT d.id AS "documentId", p.page,
            left(p.text, 400) AS excerpt,
            (1 - (p.embedding <=> ${vector}::vector))::float8 AS rank,
            row_number() OVER (
              PARTITION BY d.id
              ORDER BY p.embedding <=> ${vector}::vector, p.page
            ) AS position
          FROM "DocumentPage" p
          JOIN "Document" d ON d.id = p."documentId"
          WHERE d."ownerId" = ${ownerId}
            AND d."deletedAt" IS NULL
            AND p.embedding IS NOT NULL
            AND (p.embedding <=> ${vector}::vector) < ${MAX_EMBEDDING_DISTANCE}
        ) h
        WHERE h.position <= ${MAX_PAGES_PER_DOCUMENT}
        ORDER BY h.rank DESC, h.page
        LIMIT ${MAX_RESULTS}
      `);
    } catch (error) {
      this.logger.warn(
        `Search embeddings unavailable: ${error instanceof Error ? error.constructor.name : 'Error'}`,
      );
      return [];
    }
  }
}

/**
 * Mots de la saisie en requête par préfixe (« loyer » trouve « loyers »).
 * Ne garde que lettres et chiffres : la syntaxe tsquery ne vient jamais de l'utilisateur.
 */
export function toPrefixQuery(query: string): string {
  const words = query.match(/[\p{L}\p{N}]+/gu) ?? [];
  return words
    .slice(0, MAX_QUERY_WORDS)
    .map((word) => `${word}:*`)
    .join(' & ');
}

function searchSql(
  ownerId: string,
  query: string,
  prefixQuery: string,
): Prisma.Sql {
  return Prisma.sql`
    WITH q AS (
      SELECT websearch_to_tsquery('ordo_fr', ${query})
        || to_tsquery('ordo_simple', ${prefixQuery}) AS query
    ),
    page_hits AS (
      SELECT p."documentId", p.page, p.text,
        ts_rank(p."searchVector", q.query) AS rank,
        row_number() OVER (
          PARTITION BY p."documentId"
          ORDER BY ts_rank(p."searchVector", q.query) DESC, p.page
        ) AS position
      FROM "DocumentPage" p
      JOIN "Document" d ON d.id = p."documentId"
      CROSS JOIN q
      WHERE d."ownerId" = ${ownerId}
        AND d."deletedAt" IS NULL
        AND p."searchVector" @@ q.query
    )
    SELECT h."documentId", h.page,
      ts_headline('ordo_fr', h.text, q.query, ${HEADLINE_OPTIONS}) AS excerpt,
      h.rank::float8 AS rank
    FROM page_hits h CROSS JOIN q
    WHERE h.position <= ${MAX_PAGES_PER_DOCUMENT}
    UNION ALL
    SELECT d.id AS "documentId", NULL::int AS page, NULL::text AS excerpt,
      0::float8 AS rank
    FROM "Document" d CROSS JOIN q
    WHERE d."ownerId" = ${ownerId}
      AND d."deletedAt" IS NULL
      AND (
        to_tsvector('ordo_fr', d.title || ' ' || d."originalFilename")
        || to_tsvector('ordo_simple', d.title || ' ' || d."originalFilename")
      ) @@ q.query
  `;
}

type RankedDocument = {
  documentId: string;
  titleMatch: boolean;
  bestRank: number;
  pages: DocumentSearchPage[];
};

/** Titre ou nom de fichier trouvé d'abord, puis meilleure page. Pages dans l'ordre du document. */
function rankDocuments(rows: SearchRow[]): RankedDocument[] {
  const byDocument = new Map<string, RankedDocument>();
  for (const row of rows) {
    const entry = byDocument.get(row.documentId) ?? {
      documentId: row.documentId,
      titleMatch: false,
      bestRank: 0,
      pages: [],
    };
    if (row.page === null) {
      entry.titleMatch = true;
    } else {
      entry.bestRank = Math.max(entry.bestRank, row.rank);
      entry.pages.push({
        page: row.page,
        excerpt: (row.excerpt ?? '').replace(/\s+/g, ' ').trim(),
      });
    }
    byDocument.set(row.documentId, entry);
  }
  const ranked = [...byDocument.values()];
  for (const entry of ranked) {
    entry.pages.sort((a, b) => a.page - b.page);
  }
  return ranked.sort(
    (a, b) =>
      Number(b.titleMatch) - Number(a.titleMatch) || b.bestRank - a.bestRank,
  );
}
