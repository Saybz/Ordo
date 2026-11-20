import {
  BadGatewayException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  COMPARISON_MAX_DOCUMENTS,
  COMPARISON_MIN_DOCUMENTS,
  sanitizeComparisonFocus,
  type Comparison,
  type ComparisonDocument,
  type DocumentNotice,
} from '@ordo/shared-types';
import { NoticesService } from '../notices/notices.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  COMPARISON_MODEL,
  type ComparisonMaterialDocument,
  type ComparisonModel,
} from './comparison.model';
import { parseComparison } from './parse-comparison';

const MAX_EXCERPTS = 4;
const MAX_EXCERPTS_WITH_FOCUS = 6;
const MAX_EXCERPT_CHARS = 400;
const FALLBACK_PAGES = 2;

type Comparable = {
  document: ComparisonDocument;
  notice: DocumentNotice;
};

@Injectable()
export class ComparisonsService {
  private readonly logger = new Logger(ComparisonsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notices: NoticesService,
    @Optional()
    @Inject(COMPARISON_MODEL)
    private readonly model: ComparisonModel | null = null,
  ) {}

  /**
   * Aligne 2 à 4 Documents prêts qui ont une Notice.
   * Le premier est celui d'où part la demande. Rien n'est écrit.
   */
  async compare(
    ownerId: string,
    firstId: string,
    otherIds: string[],
    focusRaw?: string | null,
  ): Promise<Comparison> {
    const uniqueOthers = [...new Set(otherIds.map((id) => id.trim()).filter(Boolean))];
    if (uniqueOthers.length !== otherIds.length) {
      throw new ConflictException('Duplicate Document in comparison');
    }
    if (uniqueOthers.some((id) => id === firstId)) {
      throw new ConflictException('Cannot compare a Document with itself');
    }

    const total = 1 + uniqueOthers.length;
    if (total < COMPARISON_MIN_DOCUMENTS || total > COMPARISON_MAX_DOCUMENTS) {
      throw new ConflictException(
        `Comparison needs ${COMPARISON_MIN_DOCUMENTS} to ${COMPARISON_MAX_DOCUMENTS} Documents`,
      );
    }

    const focus = sanitizeComparisonFocus(focusRaw);
    const first = await this.requireComparable(ownerId, firstId);
    const others = await Promise.all(
      uniqueOthers.map((id) => this.requireComparable(ownerId, id)),
    );
    const all = [first, ...others];

    if (!this.model) {
      throw new ServiceUnavailableException("Le modèle n'est pas configuré");
    }

    const materials: ComparisonMaterialDocument[] = [];
    const knownPages: Set<number>[] = [];

    for (let i = 0; i < all.length; i++) {
      const current = all[i]!;
      const peers = all.filter((_, j) => j !== i).map((c) => c.notice);
      const excerpts = await this.excerpts(
        ownerId,
        current.document.id,
        current.notice,
        peers,
        focus,
      );
      materials.push(toMaterial(current, excerpts));
      const pages = pagesOf(current.notice, excerpts);
      for (const page of await this.textPages(
        ownerId,
        current.document.id,
      )) {
        pages.add(page);
      }
      knownPages.push(pages);
    }

    const raw = await this.model.compare({
      documents: materials,
      focus,
    });
    const parsed = parseComparison(raw, knownPages);
    if (!parsed.ok) {
      // Le modèle a répondu hors format ou avec des pages non retenues :
      // mieux un résultat vide + Relancer qu’un 502 opaque.
      this.logger.warn(
        `Comparaison illisible pour ${[firstId, ...uniqueOthers].join(', ')} : ${raw.slice(0, 240)}`,
      );
      return {
        documents: all.map((c) => c.document),
        lines: [],
      };
    }

    return {
      documents: all.map((c) => c.document),
      lines: parsed.lines,
    };
  }

  private async requireComparable(
    ownerId: string,
    documentId: string,
  ): Promise<Comparable> {
    const document = await this.prisma.document.findFirst({
      where: { id: documentId, ownerId, deletedAt: null },
      select: {
        id: true,
        title: true,
        readingStatus: true,
        mimeType: true,
      },
    });
    if (!document) throw new NotFoundException('Document not found');
    if (document.readingStatus !== 'pret') {
      throw new ConflictException('Document is not pret');
    }
    const notice = await this.notices.findForDocument(ownerId, documentId);
    if (!notice) throw new ConflictException('Document has no Notice');
    return {
      document: {
        id: document.id,
        title: document.title,
        type: notice.type,
        mimeType: document.mimeType,
      },
      notice,
    };
  }

  /**
   * Extraits du texte déjà lu : pages des faits, recherche sur les faits
   * des pairs + le focus utilisateur, puis premières pages si rien trouvé
   * (CV / image souvent page 1 seule).
   */
  private async excerpts(
    ownerId: string,
    documentId: string,
    own: DocumentNotice,
    peers: DocumentNotice[],
    focus: string | null,
  ): Promise<{ page: number; text: string }[]> {
    const limit = focus ? MAX_EXCERPTS_WITH_FOCUS : MAX_EXCERPTS;
    const byPage = new Map<number, string>();

    const factPages = [
      ...new Set(own.facts.map((fact) => fact.page).filter((page) => page > 0)),
    ];
    if (factPages.length > 0) {
      const aroundFacts = await this.prisma.$queryRaw<
        { page: number; text: string }[]
      >(Prisma.sql`
        SELECT p.page, left(p.text, ${MAX_EXCERPT_CHARS}::int) AS text
        FROM "DocumentPage" p
        JOIN "Document" d ON d.id = p."documentId"
        WHERE d.id = ${documentId}
          AND d."ownerId" = ${ownerId}
          AND d."deletedAt" IS NULL
          AND p.page IN (${Prisma.join(factPages)})
      `);
      for (const row of aroundFacts) {
        const text = row.text.trim();
        if (text.length > 0) byPage.set(row.page, text);
      }
    }

    const peerQuery = peers
      .flatMap((notice) => notice.facts)
      .flatMap((fact) => [fact.label, fact.value])
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 300);
    await this.searchPagesInto(byPage, ownerId, documentId, peerQuery, limit);

    if (focus) {
      await this.searchPagesInto(
        byPage,
        ownerId,
        documentId,
        focus.slice(0, 300),
        limit,
      );
    }

    if (byPage.size === 0) {
      const firstPages = await this.prisma.$queryRaw<
        { page: number; text: string }[]
      >(Prisma.sql`
        SELECT p.page, left(p.text, ${MAX_EXCERPT_CHARS}::int) AS text
        FROM "DocumentPage" p
        JOIN "Document" d ON d.id = p."documentId"
        WHERE d.id = ${documentId}
          AND d."ownerId" = ${ownerId}
          AND d."deletedAt" IS NULL
          AND length(trim(p.text)) > 0
        ORDER BY p.page ASC
        LIMIT ${FALLBACK_PAGES}::int
      `);
      for (const row of firstPages) {
        const text = row.text.trim();
        if (text.length > 0) byPage.set(row.page, text);
      }
    }

    return [...byPage.entries()]
      .sort(([a], [b]) => a - b)
      .slice(0, limit)
      .map(([page, text]) => ({ page, text }));
  }

  /** Pages avec du texte (pour valider les citations du modèle, hors seuls faits). */
  private async textPages(
    ownerId: string,
    documentId: string,
  ): Promise<number[]> {
    const rows = await this.prisma.$queryRaw<{ page: number }[]>(Prisma.sql`
      SELECT p.page
      FROM "DocumentPage" p
      JOIN "Document" d ON d.id = p."documentId"
      WHERE d.id = ${documentId}
        AND d."ownerId" = ${ownerId}
        AND d."deletedAt" IS NULL
        AND length(trim(p.text)) > 0
      ORDER BY p.page ASC
      LIMIT 40
    `);
    return rows.map((row) => row.page);
  }

  private async searchPagesInto(
    byPage: Map<number, string>,
    ownerId: string,
    documentId: string,
    query: string,
    limit: number,
  ): Promise<void> {
    const safe = toSearchQuery(query);
    if (!safe) return;
    try {
      const searched = await this.prisma.$queryRaw<
        { page: number; text: string }[]
      >(Prisma.sql`
        SELECT p.page, left(p.text, ${MAX_EXCERPT_CHARS}::int) AS text
        FROM "DocumentPage" p
        JOIN "Document" d ON d.id = p."documentId"
        WHERE d.id = ${documentId}
          AND d."ownerId" = ${ownerId}
          AND d."deletedAt" IS NULL
          AND p."searchVector" @@ websearch_to_tsquery('ordo_fr', ${safe})
        ORDER BY ts_rank(
          p."searchVector",
          websearch_to_tsquery('ordo_fr', ${safe})
        ) DESC
        LIMIT ${limit}::int
      `);
      for (const row of searched) {
        if (byPage.has(row.page)) continue;
        const text = row.text.trim();
        if (text.length > 0) byPage.set(row.page, text);
      }
    } catch (error) {
      this.logger.warn(
        `Comparaison search skipped: ${error instanceof Error ? error.message : 'error'}`,
      );
    }
  }
}

/** Mots seuls pour websearch_to_tsquery — évite une syntaxe utilisateur fragile. */
function toSearchQuery(raw: string): string | null {
  const words = raw.match(/[\p{L}\p{N}]{2,}/gu) ?? [];
  if (words.length === 0) return null;
  return words.slice(0, 12).join(' ');
}

function toMaterial(
  comparable: Comparable,
  excerpts: { page: number; text: string }[],
): ComparisonMaterialDocument {
  return {
    title: comparable.document.title,
    type: comparable.document.type,
    summary: comparable.notice.summary,
    facts: comparable.notice.facts.map((fact) => ({
      label: fact.label,
      value: fact.value,
      page: fact.page,
    })),
    excerpts,
  };
}

function pagesOf(
  notice: DocumentNotice,
  excerpts: { page: number }[],
): Set<number> {
  return new Set([
    ...notice.facts.map((fact) => fact.page),
    ...excerpts.map((excerpt) => excerpt.page),
  ]);
}
