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
import type {
  Comparison,
  ComparisonDocument,
  DocumentNotice,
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
const MAX_EXCERPT_CHARS = 400;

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
   * Aligne deux Documents prêts qui ont une Notice.
   * Le premier est celui d'où part la demande. Rien n'est écrit.
   */
  async compare(
    ownerId: string,
    firstId: string,
    secondId: string,
  ): Promise<Comparison> {
    const first = await this.requireComparable(ownerId, firstId);
    if (secondId === firstId) {
      throw new ConflictException('Cannot compare a Document with itself');
    }
    const second = await this.requireComparable(ownerId, secondId);
    if (!this.model) {
      throw new ServiceUnavailableException("Le modèle n'est pas configuré");
    }

    const [firstExcerpts, secondExcerpts] = await Promise.all([
      this.excerpts(ownerId, first.document.id, first.notice, second.notice),
      this.excerpts(ownerId, second.document.id, second.notice, first.notice),
    ]);

    const material: [ComparisonMaterialDocument, ComparisonMaterialDocument] = [
      toMaterial(first, firstExcerpts),
      toMaterial(second, secondExcerpts),
    ];
    const raw = await this.model.compare({ documents: material });
    const parsed = parseComparison(raw, [
      pagesOf(first.notice, firstExcerpts),
      pagesOf(second.notice, secondExcerpts),
    ]);
    if (!parsed.ok) {
      this.logger.warn(`Comparaison illisible pour ${firstId} et ${secondId}`);
      throw new BadGatewayException('Le modèle n’a pas pu répondre');
    }

    return {
      documents: [first.document, second.document],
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
   * Quelques extraits du texte déjà lu : pages des faits de ce Document,
   * puis pages trouvées avec les faits de l'autre Notice.
   * Le modèle ne reçoit pas la page entière.
   */
  private async excerpts(
    ownerId: string,
    documentId: string,
    own: DocumentNotice,
    other: DocumentNotice,
  ): Promise<{ page: number; text: string }[]> {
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

    const query = other.facts
      .flatMap((fact) => [fact.label, fact.value])
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 300);
    if (query.length >= 2) {
      const searched = await this.prisma.$queryRaw<
        { page: number; text: string }[]
      >(Prisma.sql`
        SELECT p.page, left(p.text, ${MAX_EXCERPT_CHARS}::int) AS text
        FROM "DocumentPage" p
        JOIN "Document" d ON d.id = p."documentId"
        WHERE d.id = ${documentId}
          AND d."ownerId" = ${ownerId}
          AND d."deletedAt" IS NULL
          AND p."searchVector" @@ websearch_to_tsquery('ordo_fr', ${query})
        ORDER BY ts_rank(
          p."searchVector",
          websearch_to_tsquery('ordo_fr', ${query})
        ) DESC
        LIMIT ${MAX_EXCERPTS}::int
      `);
      for (const row of searched) {
        if (byPage.has(row.page)) continue;
        const text = row.text.trim();
        if (text.length > 0) byPage.set(row.page, text);
      }
    }

    return [...byPage.entries()]
      .sort(([a], [b]) => a - b)
      .slice(0, MAX_EXCERPTS)
      .map(([page, text]) => ({ page, text }));
  }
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
