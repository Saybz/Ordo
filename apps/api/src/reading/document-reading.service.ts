import {
  Inject,
  Injectable,
  Logger,
  OnModuleInit,
  Optional,
} from '@nestjs/common';
import { PageEmbeddingsService } from '../embeddings/page-embeddings.service';
import { PrismaService } from '../prisma/prisma.service';
import { RangementsService } from '../rangements/rangements.service';
import { StorageService } from '../storage/storage.service';
import {
  buildDocumentPreviewJpeg,
  previewStorageKey,
} from './document-preview-image';
import { ReadingAlertesService } from './reading-alertes.service';
import { ReadingNoticesService } from './reading-notices.service';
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
    @Optional()
    @Inject(ReadingAlertesService)
    private readonly readingAlertes: ReadingAlertesService | null = null,
    @Optional()
    @Inject(ReadingNoticesService)
    private readonly readingNotices: ReadingNoticesService | null = null,
    @Optional()
    @Inject(RangementsService)
    private readonly rangements: RangementsService | null = null,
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
    let bytes: Buffer;
    try {
      bytes = await this.storage.getObject(document.storageKey);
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
      await this.clearNotice(documentId);
      return;
    }

    await this.storePreview(
      document.storageKey,
      document.mimeType,
      bytes,
      documentId,
    );

    const useful = hasUsefulText(pages);
    const deferReady =
      useful && (this.readingAlertes !== null || this.readingNotices !== null);
    const readingStatus = useful ? 'pret' : 'illisible';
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
        data: { readingStatus: deferReady ? 'en_analyse' : readingStatus },
      }),
    ]);
    await this.embedStoredPages(documentId);
    if (!useful) {
      await this.clearNotice(documentId);
    }
    if (!deferReady) return;
    await this.raiseAlertes(documentId);
    await this.raiseNotice(documentId);
    await this.proposeRangement(documentId);
    await this.prisma.document.update({
      where: { id: documentId },
      data: { readingStatus: 'pret' },
    });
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

  /** Une Notice ratée ne rend pas le Document illisible. */
  private async raiseNotice(documentId: string): Promise<void> {
    if (!this.readingNotices) return;
    try {
      await this.readingNotices.raise(documentId);
    } catch (error: unknown) {
      this.logger.warn(
        `Notice ignorée pour ${documentId}: ${
          error instanceof Error ? error.constructor.name : 'Error'
        }`,
      );
    }
  }

  /** Une proposition ratée ne rend pas le Document illisible. */
  private async proposeRangement(documentId: string): Promise<void> {
    if (!this.rangements) return;
    try {
      await this.rangements.propose(documentId);
    } catch (error: unknown) {
      this.logger.warn(
        `Rangement ignoré pour ${documentId}: ${
          error instanceof Error ? error.constructor.name : 'Error'
        }`,
      );
    }
  }

  /** Un Document illisible ne garde pas une Notice de l'ancienne lecture. */
  private async clearNotice(documentId: string): Promise<void> {
    if (!this.readingNotices) return;
    try {
      await this.readingNotices.clear(documentId);
    } catch (error: unknown) {
      this.logger.warn(
        `Notice non retirée pour ${documentId}: ${
          error instanceof Error ? error.constructor.name : 'Error'
        }`,
      );
    }
  }

  /** Une Alerte ratée ne rend pas le Document illisible. */
  private async raiseAlertes(documentId: string): Promise<void> {
    if (!this.readingAlertes) return;
    try {
      await this.readingAlertes.raise(documentId);
    } catch (error: unknown) {
      this.logger.warn(
        `Alertes ignorées pour ${documentId}: ${
          error instanceof Error ? error.constructor.name : 'Error'
        }`,
      );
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

  /**
   * Miniature page 1 (JPEG) à côté du fichier. Une erreur n’empêche pas la lecture.
   */
  private async storePreview(
    storageKey: string,
    mimeType: string,
    bytes: Buffer,
    documentId: string,
  ): Promise<void> {
    try {
      const jpeg = await buildDocumentPreviewJpeg(bytes, mimeType);
      if (!jpeg) return;
      await this.storage.putObject(
        previewStorageKey(storageKey),
        jpeg,
        'image/jpeg',
      );
    } catch (error: unknown) {
      this.logger.warn(
        `Aperçu ignoré pour ${documentId}: ${
          error instanceof Error ? error.message : String(error)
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
