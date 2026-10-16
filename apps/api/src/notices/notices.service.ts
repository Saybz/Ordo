import { Injectable, NotFoundException } from '@nestjs/common';
import type { DocumentNotice } from '@ordo/shared-types';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NoticesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Notice du Document pour son propriétaire. `null` s'il n'y en a pas. */
  async findForDocument(
    ownerId: string,
    documentId: string,
  ): Promise<DocumentNotice | null> {
    const notice = await this.prisma.notice.findFirst({
      where: { documentId, ownerId, document: { deletedAt: null } },
      include: { facts: { orderBy: { position: 'asc' } } },
    });
    if (!notice) return null;
    return {
      type: notice.type,
      summary: notice.summary,
      updatedAt: notice.updatedAt.toISOString(),
      facts: notice.facts.map((fact) => ({
        id: fact.id,
        label: fact.label,
        value: fact.value,
        page: fact.page,
      })),
    };
  }

  /**
   * Retire un fait. Le type et le résumé restent, même s'il ne reste plus de fait.
   * Une lecture suivante peut reposer le même fait.
   */
  async ignoreFact(
    ownerId: string,
    documentId: string,
    factId: string,
  ): Promise<DocumentNotice> {
    const deleted = await this.prisma.noticeFact.deleteMany({
      where: {
        id: factId,
        documentId,
        notice: { ownerId, document: { deletedAt: null } },
      },
    });
    if (deleted.count !== 1) {
      throw new NotFoundException();
    }
    const notice = await this.findForDocument(ownerId, documentId);
    if (!notice) throw new NotFoundException();
    return notice;
  }

  /**
   * Remplace la Notice du Document. `null` la retire.
   * Le Document doit appartenir au User et ne pas être en Corbeille.
   */
  async replaceForDocument(
    ownerId: string,
    documentId: string,
    notice: DocumentNotice | null,
  ): Promise<void> {
    const document = await this.prisma.document.findFirst({
      where: { id: documentId, ownerId, deletedAt: null },
      select: { id: true },
    });
    if (!document) return;

    await this.prisma.$transaction(async (tx) => {
      await tx.notice.deleteMany({ where: { documentId, ownerId } });
      if (!notice) return;
      await tx.notice.create({
        data: {
          documentId,
          ownerId,
          type: notice.type,
          summary: notice.summary,
          facts: {
            create: notice.facts.map((fact, position) => ({
              label: fact.label,
              value: fact.value,
              page: fact.page,
              position,
            })),
          },
        },
      });
    });
  }

  /** Retire la Notice, par exemple quand la lecture devient illisible. */
  async clear(documentId: string): Promise<void> {
    await this.prisma.notice.deleteMany({ where: { documentId } });
  }

  /** La Copie reprend la Notice, puisqu'elle reprend le texte. */
  async copy(
    ownerId: string,
    sourceId: string,
    targetId: string,
  ): Promise<void> {
    const source = await this.prisma.notice.findFirst({
      where: { documentId: sourceId, ownerId },
      include: { facts: { orderBy: { position: 'asc' } } },
    });
    if (!source) return;
    await this.prisma.notice.create({
      data: {
        documentId: targetId,
        ownerId,
        type: source.type,
        summary: source.summary,
        facts: {
          create: source.facts.map((fact) => ({
            label: fact.label,
            value: fact.value,
            page: fact.page,
            position: fact.position,
          })),
        },
      },
    });
  }
}
