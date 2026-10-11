import {
  Inject,
  Injectable,
  Logger,
  OnModuleInit,
  Optional,
} from '@nestjs/common';
import { PageEmbeddingsService } from '../embeddings/page-embeddings.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import {
  TEXT_EXTRACTOR,
  type ExtractedPage,
  type TextExtractor,
} from './text-extractor';

@Injectable()
export class DocumentReadingService implements OnModuleInit {
  private readonly logger = new Logger(DocumentReadingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    @Inject(TEXT_EXTRACTOR) private readonly extractor: TextExtractor,
    @Optional()
    @Inject(PageEmbeddingsService)
    private readonly embeddings: PageEmbeddingsService | null = null,
  ) {}

  onModuleInit(): void {
    this.scheduleResume();
  }

  /** Déclenche la lecture sans bloquer l'appelant (upload / démarrage). */
  schedule(documentId: string): void {
    void this.process(documentId).catch((error: unknown) => {
      this.logger.error(
        `Lecture échouée pour ${documentId}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    });
  }

  async process(documentId: string): Promise<void> {
    const document = await this.prisma.document.findFirst({
      where: { id: documentId, deletedAt: null },
      select: {
        id: true,
        storageKey: true,
        mimeType: true,
      },
    });
    if (!document) {
      return;
    }

    let pages: ExtractedPage[];
    try {
      const bytes = await this.storage.getObject(document.storageKey);
      pages = await this.extractor.extract(bytes, document.mimeType);
    } catch (error: unknown) {
      this.logger.warn(
        `Extraction impossible pour ${documentId}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      await this.prisma.$transaction([
        this.prisma.documentPage.deleteMany({
          where: { documentId },
        }),
        this.prisma.document.update({
          where: { id: documentId },
          data: { readingStatus: 'illisible' },
        }),
      ]);
      return;
    }

    const readingStatus = hasUsefulText(pages) ? 'pret' : 'illisible';
    await this.prisma.$transaction([
      this.prisma.documentPage.deleteMany({ where: { documentId } }),
      this.prisma.documentPage.createMany({
        data: pages.map((page) => ({
          documentId,
          page: page.page,
          text: page.text,
        })),
      }),
      this.prisma.document.update({
        where: { id: documentId },
        data: { readingStatus },
      }),
    ]);
    await this.embedStoredPages(documentId);
  }

  async copyPages(sourceId: string, targetId: string): Promise<void> {
    const pages = await this.prisma.documentPage.findMany({
      where: { documentId: sourceId },
      select: { page: true, text: true },
    });
    if (pages.length === 0) {
      return;
    }
    await this.prisma.documentPage.createMany({
      data: pages.map((page) => ({
        documentId: targetId,
        page: page.page,
        text: page.text,
      })),
    });
  }

  async resumePending(): Promise<void> {
    const pending = await this.prisma.document.findMany({
      where: { readingStatus: 'en_analyse', deletedAt: null },
      select: { id: true },
    });
    for (const { id } of pending) {
      await this.process(id);
    }
  }

  /** Le texte lu reste utilisable si la vectorisation échoue. */
  private async embedStoredPages(documentId: string): Promise<void> {
    if (!this.embeddings) return;
    try {
      await this.embeddings.embedDocument(documentId);
    } catch (error: unknown) {
      this.logger.warn(
        `Vectorisation ignorée pour ${documentId}: ${
          error instanceof Error ? error.constructor.name : 'Error'
        }`,
      );
    }
  }

  private scheduleResume(): void {
    void this.resumePending().catch((error: unknown) => {
      this.logger.error(
        `Reprise des lectures en attente échouée: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    });
  }
}

function hasUsefulText(pages: ExtractedPage[]): boolean {
  return pages.some((page) => page.text.trim().length > 0);
}
