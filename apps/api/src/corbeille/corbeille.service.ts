import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { CorbeilleItem, DocumentSummary } from '@ordo/shared-types';
import { toDocumentSummary } from '../documents/document-summary';
import { PrismaService } from '../prisma/prisma.service';
import type { CorbeilleConfig } from './corbeille-config';
import { CORBEILLE_CONFIG } from './corbeille.tokens';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Côté utilisateur : lister et restaurer. La destruction reste à la purge (secret d'ops). */
@Injectable()
export class CorbeilleService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(CORBEILLE_CONFIG) private readonly config: CorbeilleConfig,
  ) {}

  async list(ownerId: string): Promise<CorbeilleItem[]> {
    const documents = await this.prisma.document.findMany({
      where: { ownerId, deletedAt: { not: null } },
      include: { folder: { select: { name: true } } },
      orderBy: { deletedAt: 'desc' },
    });
    return documents.map((document) => {
      const deletedAt = document.deletedAt as Date;
      return {
        ...toDocumentSummary(document),
        folderName: document.folder?.name ?? null,
        deletedAt: deletedAt.toISOString(),
        purgeAt: new Date(
          deletedAt.getTime() + this.config.retentionDays * DAY_MS,
        ).toISOString(),
      };
    });
  }

  /** Revient à son Folder s'il existe encore ; sinon `folderId` est déjà null (FK SetNull) → racine. */
  async restore(ownerId: string, documentId: string): Promise<DocumentSummary> {
    const { count } = await this.prisma.document.updateMany({
      where: { id: documentId, ownerId, deletedAt: { not: null } },
      data: { deletedAt: null },
    });
    if (count === 0) {
      throw new NotFoundException('Document not found in Corbeille');
    }
    const document = await this.prisma.document.findUniqueOrThrow({
      where: { id: documentId },
    });
    return toDocumentSummary(document);
  }
}
