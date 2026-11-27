import { Injectable, NotFoundException } from '@nestjs/common';
import type { DocumentPossibleDoublon } from '@ordo/shared-types';
import { PrismaService } from '../prisma/prisma.service';
import {
  findPossibleDoublon,
  type DoublonCandidate,
} from './match-possible-doublon';

const CANDIDATE_LIMIT = 80;

@Injectable()
export class DoublonsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Après pose / remplacement de Notice : crée ou retire la suspicion
   * sur ce Document (bandeau fiche).
   */
  async evaluateAfterNotice(
    ownerId: string,
    documentId: string,
  ): Promise<void> {
    const document = await this.prisma.document.findFirst({
      where: { id: documentId, ownerId, deletedAt: null },
      select: {
        id: true,
        title: true,
        contentHash: true,
        notice: {
          select: {
            type: true,
            facts: { select: { label: true, value: true } },
          },
        },
      },
    });
    if (!document?.notice) {
      await this.prisma.possibleDoublon.deleteMany({ where: { documentId } });
      return;
    }

    const anchor: DoublonCandidate = {
      id: document.id,
      title: document.title,
      type: document.notice.type,
      contentHash: document.contentHash,
      facts: document.notice.facts,
    };

    const others = await this.prisma.document.findMany({
      where: {
        ownerId,
        deletedAt: null,
        id: { not: documentId },
        notice: { is: { type: document.notice.type } },
      },
      select: {
        id: true,
        title: true,
        contentHash: true,
        notice: {
          select: {
            type: true,
            facts: { select: { label: true, value: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: CANDIDATE_LIMIT,
    });

    const candidates: DoublonCandidate[] = others.flatMap((row) => {
      if (!row.notice) return [];
      return [
        {
          id: row.id,
          title: row.title,
          type: row.notice.type,
          contentHash: row.contentHash,
          facts: row.notice.facts,
        },
      ];
    });

    const match = findPossibleDoublon(anchor, candidates);
    if (!match) {
      await this.prisma.possibleDoublon.deleteMany({ where: { documentId } });
      return;
    }

    await this.prisma.possibleDoublon.upsert({
      where: { documentId },
      create: {
        ownerId,
        documentId,
        otherDocumentId: match.otherId,
        reason: match.reason,
        dismissedAt: null,
      },
      update: {
        otherDocumentId: match.otherId,
        reason: match.reason,
        dismissedAt: null,
      },
    });
  }

  /** Suspicion ouverte pour la fiche. `null` si absente, écartée, ou l’autre est en Corbeille. */
  async findForDocument(
    ownerId: string,
    documentId: string,
  ): Promise<DocumentPossibleDoublon | null> {
    const row = await this.prisma.possibleDoublon.findFirst({
      where: {
        ownerId,
        documentId,
        dismissedAt: null,
        document: { deletedAt: null },
        otherDocument: { deletedAt: null },
      },
      select: {
        reason: true,
        otherDocument: { select: { id: true, title: true } },
      },
    });
    if (!row) return null;
    return {
      other: { id: row.otherDocument.id, title: row.otherDocument.title },
      reason: row.reason,
    };
  }

  /** « Ce n’est pas un doublon » — ne revient pas tant que la Notice n’est pas reposée. */
  async ecarter(ownerId: string, documentId: string): Promise<void> {
    const updated = await this.prisma.possibleDoublon.updateMany({
      where: { ownerId, documentId, dismissedAt: null },
      data: { dismissedAt: new Date() },
    });
    if (updated.count !== 1) {
      throw new NotFoundException('Possible doublon not found');
    }
  }
}
