import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  AlertePriority,
  AlerteSummary,
  CreateAlerteRequest,
} from '@ordo/shared-types';
import { PrismaService } from '../prisma/prisma.service';
import { isIsoDate } from '../reading/parse-reading-alertes';

const PRIORITY_RANK: Record<AlertePriority, number> = {
  urgente: 0,
  a_noter: 1,
};

@Injectable()
export class AlertesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    ownerId: string,
    dto: CreateAlerteRequest,
  ): Promise<AlerteSummary> {
    const document = await this.prisma.document.findFirst({
      where: { id: dto.documentId, ownerId, deletedAt: null },
      select: { id: true },
    });
    if (!document) {
      throw new NotFoundException('Document not found');
    }

    const alerte = await this.prisma.alerte.create({
      data: {
        documentId: document.id,
        ownerId,
        page: dto.page,
        message: dto.message.trim(),
        priority: dto.priority ?? 'a_noter',
        dueOn: toDueDate(dto.dueOn),
      },
    });
    return this.toSummary(alerte);
  }

  /**
   * Ferme les Alertes ouvertes de ce Document et pose celles de la nouvelle lecture.
   * Le Document doit appartenir au User et ne pas être en Corbeille.
   */
  async replaceForDocument(
    ownerId: string,
    documentId: string,
    items: {
      page: number;
      message: string;
      priority: AlertePriority;
      dueOn?: string | null;
    }[],
  ): Promise<void> {
    const document = await this.prisma.document.findFirst({
      where: { id: documentId, ownerId, deletedAt: null },
      select: { id: true },
    });
    if (!document) return;

    const dismissedAt = new Date();
    await this.prisma.$transaction([
      this.prisma.alerte.updateMany({
        where: { documentId, ownerId, dismissedAt: null },
        data: { dismissedAt },
      }),
      ...items.map((item) =>
        this.prisma.alerte.create({
          data: {
            documentId,
            ownerId,
            page: item.page,
            message: item.message.trim(),
            priority: item.priority,
            dueOn: toDueDate(item.dueOn),
          },
        }),
      ),
    ]);
  }

  async listOpen(ownerId: string): Promise<AlerteSummary[]> {
    const alertes = await this.prisma.alerte.findMany({
      where: {
        ownerId,
        dismissedAt: null,
        document: { deletedAt: null },
      },
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
    });
    return alertes
      .slice()
      .sort((a, b) => compareOpen(a, b))
      .map((a) => this.toSummary(a));
  }

  /**
   * Alertes ouvertes des Documents donnés, hors Corbeille.
   * Même tri que la liste globale. Liste vide → aucun résultat.
   */
  async listOpenForDocuments(
    ownerId: string,
    documentIds: string[],
  ): Promise<AlerteSummary[]> {
    if (documentIds.length === 0) return [];

    const alertes = await this.prisma.alerte.findMany({
      where: {
        ownerId,
        dismissedAt: null,
        documentId: { in: documentIds },
        document: { deletedAt: null },
      },
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
    });
    return alertes
      .slice()
      .sort((a, b) => compareOpen(a, b))
      .map((a) => this.toSummary(a));
  }

  async dismiss(ownerId: string, alerteId: string): Promise<AlerteSummary> {
    const existing = await this.prisma.alerte.findFirst({
      where: { id: alerteId, ownerId },
    });
    if (!existing) {
      throw new NotFoundException('Alerte not found');
    }
    if (existing.dismissedAt) {
      return this.toSummary(existing);
    }

    const alerte = await this.prisma.alerte.update({
      where: { id: alerteId },
      data: { dismissedAt: new Date() },
    });
    return this.toSummary(alerte);
  }

  private toSummary(alerte: {
    id: string;
    documentId: string;
    page: number;
    message: string;
    priority: AlertePriority;
    dueOn: Date | null;
    dismissedAt: Date | null;
    createdAt: Date;
  }): AlerteSummary {
    return {
      id: alerte.id,
      documentId: alerte.documentId,
      page: alerte.page,
      message: alerte.message,
      priority: alerte.priority,
      dueOn: alerte.dueOn ? isoDate(alerte.dueOn) : null,
      dismissedAt: alerte.dismissedAt?.toISOString() ?? null,
      createdAt: alerte.createdAt.toISOString(),
    };
  }
}

function compareOpen(
  a: { priority: AlertePriority; dueOn: Date | null; createdAt: Date },
  b: { priority: AlertePriority; dueOn: Date | null; createdAt: Date },
): number {
  const byPriority = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
  if (byPriority !== 0) return byPriority;
  if (a.priority === 'urgente') {
    if (a.dueOn && b.dueOn) return a.dueOn.getTime() - b.dueOn.getTime();
    if (a.dueOn) return -1;
    if (b.dueOn) return 1;
  }
  return b.createdAt.getTime() - a.createdAt.getTime();
}

function toDueDate(value: string | null | undefined): Date | null {
  if (!value || !isIsoDate(value)) return null;
  return new Date(`${value}T00:00:00.000Z`);
}

function isoDate(value: Date): string {
  const month = String(value.getUTCMonth() + 1).padStart(2, '0');
  const day = String(value.getUTCDate()).padStart(2, '0');
  return `${value.getUTCFullYear()}-${month}-${day}`;
}
