import { Inject, Injectable, Logger } from '@nestjs/common';
import type { CorbeillePurgeResponse } from '@ordo/shared-types';
import { PrismaService } from '../prisma/prisma.service';
import { previewStorageKey } from '../reading/document-preview-image';
import { StorageService } from '../storage/storage.service';
import type { CorbeilleConfig } from './corbeille-config';
import { CORBEILLE_CONFIG } from './corbeille.tokens';

@Injectable()
export class CorbeillePurgeService {
  private readonly logger = new Logger(CorbeillePurgeService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    @Inject(CORBEILLE_CONFIG) private readonly config: CorbeilleConfig,
  ) {}

  async purgeExpired(now: Date = new Date()): Promise<CorbeillePurgeResponse> {
    const cutoff = new Date(
      now.getTime() - this.config.retentionDays * 24 * 60 * 60 * 1000,
    );

    return this.destroyMany({
      deletedAt: { not: null, lte: cutoff },
    });
  }

  /** Vide la Corbeille d’un User : destruction immédiate des octets + lignes. */
  async emptyForOwner(ownerId: string): Promise<CorbeillePurgeResponse> {
    return this.destroyMany({
      ownerId,
      deletedAt: { not: null },
    });
  }

  private async destroyMany(where: {
    ownerId?: string;
    deletedAt: { not: null; lte?: Date };
  }): Promise<CorbeillePurgeResponse> {
    const candidates = await this.prisma.document.findMany({
      where,
      select: { id: true, storageKey: true },
    });

    let purged = 0;
    let failed = 0;

    for (const doc of candidates) {
      try {
        await this.storage.deleteObject(doc.storageKey);
        await this.storage.deleteObject(previewStorageKey(doc.storageKey));
        await this.prisma.document.delete({ where: { id: doc.id } });
        purged += 1;
      } catch (error) {
        failed += 1;
        this.logger.warn(
          `Corbeille purge failed for document ${doc.id}: ${
            error instanceof Error ? error.message : 'unknown error'
          }`,
        );
      }
    }

    return { purged, failed };
  }
}
