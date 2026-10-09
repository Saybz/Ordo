import { Injectable, NotFoundException } from '@nestjs/common';
import type { AlerteSummary, CreateAlerteRequest } from '@ordo/shared-types';
import { PrismaService } from '../prisma/prisma.service';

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
      },
    });
    return this.toSummary(alerte);
  }

  async listOpen(ownerId: string): Promise<AlerteSummary[]> {
    const alertes = await this.prisma.alerte.findMany({
      where: {
        ownerId,
        dismissedAt: null,
        document: { deletedAt: null },
      },
      orderBy: { createdAt: 'desc' },
    });
    return alertes.map((a) => this.toSummary(a));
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
    dismissedAt: Date | null;
    createdAt: Date;
  }): AlerteSummary {
    return {
      id: alerte.id,
      documentId: alerte.documentId,
      page: alerte.page,
      message: alerte.message,
      dismissedAt: alerte.dismissedAt?.toISOString() ?? null,
      createdAt: alerte.createdAt.toISOString(),
    };
  }
}
