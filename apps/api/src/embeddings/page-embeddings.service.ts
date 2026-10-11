import { Inject, Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PAGE_EMBEDDER, type PageEmbedder } from './page-embedder';
import { MAX_EMBED_CHARS, toVectorLiteral } from './vector-literal';

const EMBED_BATCH = 16;
/** Borné pour qu'une question ne vectorise pas une bibliothèque entière d'un coup. */
const EMBED_BATCHES = 8;

/** Préfixes nomic-embed-text : sans eux, une question et une page ne se rejoignent pas. */
function asDocument(text: string): string {
  return `search_document: ${text.slice(0, MAX_EMBED_CHARS)}`;
}

function asQuery(text: string): string {
  return `search_query: ${text.slice(0, MAX_EMBED_CHARS)}`;
}

type PageRow = {
  documentId: string;
  page: number;
  text: string;
  title: string;
};

@Injectable()
export class PageEmbeddingsService {
  private readonly logger = new Logger(PageEmbeddingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(PAGE_EMBEDDER) private readonly embedder: PageEmbedder,
  ) {}

  /** Pages de ce Document encore sans vecteur. Échec : le texte lu reste en place. */
  async embedDocument(documentId: string): Promise<void> {
    if (!this.embedder.enabled) return;
    const rows = await this.prisma.$queryRaw<PageRow[]>(Prisma.sql`
      SELECT p."documentId", p.page, p.text, d.title
      FROM "DocumentPage" p
      JOIN "Document" d ON d.id = p."documentId"
      WHERE p."documentId" = ${documentId}
        AND p.embedding IS NULL
        AND length(btrim(p.text)) > 0
    `);
    await this.writeEmbeddings(rows);
  }

  /**
   * Pages actives de ce User encore sans vecteur.
   * Huit paquets au plus : la question suivante reprend le reste.
   */
  async embedMissing(ownerId: string): Promise<void> {
    if (!this.embedder.enabled) return;
    for (let batch = 0; batch < EMBED_BATCHES; batch += 1) {
      const rows = await this.prisma.$queryRaw<PageRow[]>(Prisma.sql`
        SELECT p."documentId", p.page, p.text, d.title
        FROM "DocumentPage" p
        JOIN "Document" d ON d.id = p."documentId"
        WHERE d."ownerId" = ${ownerId}
          AND d."deletedAt" IS NULL
          AND p.embedding IS NULL
          AND length(btrim(p.text)) > 0
        LIMIT ${EMBED_BATCH}
      `);
      if (rows.length === 0) return;
      await this.writeEmbeddings(rows);
    }
  }

  /** Null si les embeddings ne sont pas configurés ou si le vecteur est inutilisable. */
  async embedQuery(text: string): Promise<string | null> {
    if (!this.embedder.enabled) return null;
    const [vector] = await this.embedder.embed([asQuery(text)]);
    const literal = vector ? toVectorLiteral(vector) : null;
    if (!literal) {
      this.logger.warn('Embedding de la question inutilisable');
    }
    return literal;
  }

  private async writeEmbeddings(rows: PageRow[]): Promise<void> {
    for (let offset = 0; offset < rows.length; offset += EMBED_BATCH) {
      const chunk = rows.slice(offset, offset + EMBED_BATCH);
      const vectors = await this.embedder.embed(
        chunk.map((row) => asDocument(`${row.title}\n\n${row.text}`)),
      );
      if (vectors.length !== chunk.length) {
        this.logger.warn('Réponse d’embeddings incomplète');
        continue;
      }
      for (let index = 0; index < chunk.length; index += 1) {
        const literal = toVectorLiteral(vectors[index] ?? []);
        const row = chunk[index];
        if (!literal || !row) {
          this.logger.warn('Vecteur de page ignoré');
          continue;
        }
        await this.prisma.$executeRaw(Prisma.sql`
          UPDATE "DocumentPage"
          SET embedding = ${literal}::vector
          WHERE "documentId" = ${row.documentId} AND page = ${row.page}
        `);
      }
    }
  }
}
