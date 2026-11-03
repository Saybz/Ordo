import {
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import type { DocumentRangement } from '@ordo/shared-types';
import { NoticesService } from '../notices/notices.service';
import { PrismaService } from '../prisma/prisma.service';
import { listFolderPaths, resolvePath, type FolderNode } from './folder-paths';
import { parseRangement } from './parse-rangement';
import { RANGEMENT_MODEL, type RangementModel } from './rangement.model';

/** Assez pour une bibliothèque personnelle, sans gonfler l'appel au modèle. */
const MAX_FOLDER_PATHS = 200;
/** Deux appels à la fois, comme la Notice : un import groupé fait tomber le modèle. */
const RANGEMENT_CONCURRENCY = 2;

/** Proposition ouverte d'un Document actif, encore à la racine. */
const openAtRoot = {
  dismissedAt: null,
  document: { deletedAt: null, folderId: null },
} as const;

/** Noms déjà en bibliothèque, puis le nombre de dossiers encore à créer. */
function presented(
  existing: readonly FolderNode[],
  missing: readonly string[],
): DocumentRangement {
  return {
    path: [...existing.map((folder) => folder.name), ...missing],
    nouveau: missing.length > 0,
    aCreer: missing.length,
  };
}

@Injectable()
export class RangementsService {
  private readonly logger = new Logger(RangementsService.name);
  private active = 0;
  private readonly waiting: (() => void)[] = [];

  constructor(
    private readonly prisma: PrismaService,
    private readonly notices: NoticesService,
    @Optional()
    @Inject(RANGEMENT_MODEL)
    private readonly model: RangementModel | null = null,
  ) {}

  /**
   * Propose un Folder pour un Document à la racine qui a une Notice.
   * Rien si la proposition a déjà été écartée. Un échec du modèle ne pose rien.
   */
  async propose(documentId: string): Promise<void> {
    if (!this.model) return;

    const document = await this.prisma.document.findFirst({
      where: { id: documentId, deletedAt: null, folderId: null },
      select: {
        id: true,
        ownerId: true,
        title: true,
        rangement: { select: { dismissedAt: true } },
      },
    });
    if (!document || document.rangement?.dismissedAt) return;

    const notice = await this.notices.findForDocument(
      document.ownerId,
      document.id,
    );
    if (!notice) return;

    const folders = await this.listFolders(document.ownerId);
    const model = this.model;
    let raw: string;
    try {
      raw = await this.withSlot(() =>
        model.propose({
          title: document.title,
          notice,
          folderPaths: listFolderPaths(folders).slice(0, MAX_FOLDER_PATHS),
        }),
      );
    } catch (error: unknown) {
      this.logger.warn(
        `Rangement ignoré pour ${documentId}: ${
          error instanceof Error ? error.constructor.name : 'Error'
        }`,
      );
      return;
    }

    const path = parseRangement(raw);
    if (!path) {
      if (!/^aucun\.?$/i.test(raw.trim())) {
        this.logger.warn(`Rangement illisible pour ${documentId}`);
      }
      return;
    }

    await this.prisma.rangement.upsert({
      where: { documentId: document.id },
      create: { documentId: document.id, ownerId: document.ownerId, path },
      update: { path },
    });
  }

  /**
   * Documents prêts, à la racine, avec une Notice, et sans ligne de rangement.
   * Une proposition écartée a une ligne : elle ne revient pas.
   */
  async eligibleIds(ownerId: string): Promise<string[]> {
    const documents = await this.prisma.document.findMany({
      where: {
        ownerId,
        deletedAt: null,
        folderId: null,
        readingStatus: 'pret',
        notice: { isNot: null },
        rangement: { is: null },
      },
      select: { id: true },
      orderBy: { updatedAt: 'desc' },
    });
    return documents.map((document) => document.id);
  }

  /** Lance une proposition pour chaque Document éligible. Le modèle reste en file. */
  async catchUp(ownerId: string): Promise<number> {
    const ids = await this.eligibleIds(ownerId);
    for (const id of ids) {
      void this.propose(id).catch((error: unknown) => {
        this.logger.warn(
          `Rattrapage ignoré pour ${id}: ${
            error instanceof Error ? error.constructor.name : 'Error'
          }`,
        );
      });
    }
    return ids.length;
  }

  /** Propositions ouvertes du User, une lecture des Folders pour toutes. */
  async listOpen(
    ownerId: string,
  ): Promise<{ documentId: string; rangement: DocumentRangement }[]> {
    const rows = await this.prisma.rangement.findMany({
      where: { ownerId, ...openAtRoot },
      select: { documentId: true, path: true },
    });
    const folders = await this.listFolders(ownerId);
    return rows.map((row) => {
      const { existing, missing } = resolvePath(folders, row.path);
      return {
        documentId: row.documentId,
        rangement: presented(existing, missing),
      };
    });
  }

  /** Proposition ouverte, avec les noms des Folders tels qu'ils existent aujourd'hui. */
  async findForDocument(
    ownerId: string,
    documentId: string,
  ): Promise<DocumentRangement | null> {
    const rangement = await this.prisma.rangement.findFirst({
      where: { documentId, ownerId, ...openAtRoot },
      select: { path: true },
    });
    if (!rangement) return null;

    const { existing, missing } = resolvePath(
      await this.listFolders(ownerId),
      rangement.path,
    );
    return presented(existing, missing);
  }

  /**
   * Crée les Folders manquants, range le Document et retire la proposition.
   * Verrou par User : deux acceptations simultanées ne créent pas deux fois le même Folder.
   */
  async accept(ownerId: string, documentId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT 1 FROM (SELECT pg_advisory_xact_lock(hashtext(${ownerId}))) AS locked`;

      const rangement = await tx.rangement.findFirst({
        where: { documentId, ownerId, ...openAtRoot },
        select: { path: true },
      });
      if (!rangement) {
        throw new NotFoundException('Rangement not found');
      }

      const folders = await tx.folder.findMany({
        where: { ownerId },
        select: { id: true, name: true, parentId: true },
        orderBy: { createdAt: 'asc' },
      });
      const { existing, missing } = resolvePath(folders, rangement.path);

      let folderId = existing.at(-1)?.id ?? null;
      for (const name of missing) {
        const created = await tx.folder.create({
          data: { ownerId, name, parentId: folderId },
          select: { id: true },
        });
        folderId = created.id;
      }

      await tx.document.update({
        where: { id: documentId },
        data: { folderId },
      });
      await tx.rangement.delete({ where: { documentId } });
    });
  }

  /** Écarte la proposition pour de bon. 404 s'il n'y en a pas d'ouverte. */
  async dismiss(ownerId: string, documentId: string): Promise<void> {
    const dismissed = await this.prisma.rangement.updateMany({
      where: { documentId, ownerId, ...openAtRoot },
      data: { dismissedAt: new Date() },
    });
    if (dismissed.count === 0) {
      throw new NotFoundException('Rangement not found');
    }
  }

  /** Un déplacement à la main vaut refus de la proposition. */
  async dismissOnMove(documentId: string): Promise<void> {
    await this.prisma.rangement.updateMany({
      where: { documentId, dismissedAt: null },
      data: { dismissedAt: new Date() },
    });
  }

  /** Une place libérée passe directement au suivant, sans laisser entrer un nouveau venu. */
  private async withSlot<T>(run: () => Promise<T>): Promise<T> {
    if (this.active >= RANGEMENT_CONCURRENCY) {
      await new Promise<void>((resolve) => this.waiting.push(resolve));
    } else {
      this.active += 1;
    }
    try {
      return await run();
    } finally {
      const next = this.waiting.shift();
      if (next) next();
      else this.active -= 1;
    }
  }

  private listFolders(ownerId: string): Promise<FolderNode[]> {
    return this.prisma.folder.findMany({
      where: { ownerId },
      select: { id: true, name: true, parentId: true },
      orderBy: { createdAt: 'asc' },
    });
  }
}
