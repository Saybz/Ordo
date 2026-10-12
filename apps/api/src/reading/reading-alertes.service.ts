import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { AlertesService } from '../alertes/alertes.service';
import { PrismaService } from '../prisma/prisma.service';
import { parseReadingAlertes } from './parse-reading-alertes';
import {
  READING_ALERTE_MODEL,
  type ReadingAlerteModel,
} from './reading-alerte.model';

const MAX_PAGES = 10;
const MAX_PAGE_CHARS = 1200;

@Injectable()
export class ReadingAlertesService {
  private readonly logger = new Logger(ReadingAlertesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly alertes: AlertesService,
    @Optional()
    @Inject(READING_ALERTE_MODEL)
    private readonly model: ReadingAlerteModel | null = null,
  ) {}

  /** Pose ou remplace les Alertes d'un Document prêt. Un échec ne change pas le statut. */
  async raise(documentId: string): Promise<void> {
    if (!this.model) return;

    const document = await this.prisma.document.findFirst({
      where: { id: documentId, deletedAt: null },
      select: {
        id: true,
        ownerId: true,
        title: true,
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
        `Alertes ignorées pour ${documentId}: ${
          error instanceof Error ? error.constructor.name : 'Error'
        }`,
      );
      return;
    }

    const parsed = parseReadingAlertes(
      raw,
      new Set(pages.map((page) => page.page)),
    );
    if (!parsed.replace) {
      this.logger.warn(`Alertes illisibles pour ${documentId}`);
      return;
    }

    await this.alertes.replaceForDocument(
      document.ownerId,
      document.id,
      parsed.alertes,
    );
  }
}
