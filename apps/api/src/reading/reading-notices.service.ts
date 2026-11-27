import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { DoublonsService } from '../doublons/doublons.service';
import { NoticesService } from '../notices/notices.service';
import { PrismaService } from '../prisma/prisma.service';
import { parseReadingNotice } from './parse-reading-notice';
import {
  READING_NOTICE_MODEL,
  type ReadingNoticeModel,
} from './reading-notice.model';
import { shouldAutoRenameTitle } from './should-auto-rename-title';

const MAX_PAGES = 10;
const MAX_PAGE_CHARS = 1200;
/** Deux appels à la fois : un lot entier en parallèle fait tomber le modèle. */
const NOTICE_CONCURRENCY = 2;

@Injectable()
export class ReadingNoticesService {
  private readonly logger = new Logger(ReadingNoticesService.name);
  private readonly waiting: string[] = [];
  private readonly queued = new Set<string>();
  private active = 0;

  constructor(
    private readonly prisma: PrismaService,
    private readonly notices: NoticesService,
    private readonly doublons: DoublonsService,
    @Optional()
    @Inject(READING_NOTICE_MODEL)
    private readonly model: ReadingNoticeModel | null = null,
  ) {}

  /**
   * Déclenche la Notice sans bloquer l'appelant (fiche / rattrapage).
   * `front` passe devant le rattrapage : un clic sur la fiche n'attend pas le lot.
   */
  schedule(documentId: string, front = false): void {
    if (this.queued.has(documentId)) return;
    this.queued.add(documentId);
    if (front) this.waiting.unshift(documentId);
    else this.waiting.push(documentId);
    this.pump();
  }

  private pump(): void {
    while (this.active < NOTICE_CONCURRENCY && this.waiting.length > 0) {
      const documentId = this.waiting.shift();
      if (!documentId) return;
      this.active += 1;
      void this.raise(documentId)
        .catch((error: unknown) => {
          this.logger.error(
            `Notice échouée pour ${documentId}: ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
        })
        .finally(() => {
          this.queued.delete(documentId);
          this.active -= 1;
          this.pump();
        });
    }
  }

  /** Pose ou retire la Notice d'un Document prêt. Un échec ne change pas le statut. */
  async raise(documentId: string): Promise<void> {
    if (!this.model) return;

    const document = await this.prisma.document.findFirst({
      where: { id: documentId, deletedAt: null },
      select: {
        id: true,
        ownerId: true,
        title: true,
        originalFilename: true,
        pages: {
          select: { page: true, text: true },
          orderBy: { page: 'asc' },
        },
      },
    });
    if (!document) return;

    const pages = document.pages
      .map((page) => ({
        page: page.page,
        text: page.text.replace(/\s+/g, ' ').trim().slice(0, MAX_PAGE_CHARS),
      }))
      .filter((page) => page.text.length > 0)
      .slice(0, MAX_PAGES);
    if (pages.length === 0) return;

    let raw: string;
    try {
      raw = await this.model.propose(document.title, pages);
    } catch (error: unknown) {
      this.logger.warn(
        `Notice ignorée pour ${documentId}: ${
          error instanceof Error ? error.constructor.name : 'Error'
        }`,
      );
      return;
    }

    const parsed = parseReadingNotice(
      raw,
      new Set(pages.map((page) => page.page)),
    );
    if (!parsed.replace) {
      this.logger.warn(`Notice illisible pour ${documentId}`);
      return;
    }

    await this.notices.replaceForDocument(
      document.ownerId,
      document.id,
      parsed.notice,
    );

    const proposed = parsed.proposedTitle?.trim();
    if (
      proposed &&
      shouldAutoRenameTitle(document.title, document.originalFilename)
    ) {
      await this.prisma.document.update({
        where: { id: document.id },
        data: { title: proposed },
      });
    }

    await this.doublons.evaluateAfterNotice(document.ownerId, document.id);
  }

  clear(documentId: string): Promise<void> {
    return this.notices.clear(documentId);
  }
}
