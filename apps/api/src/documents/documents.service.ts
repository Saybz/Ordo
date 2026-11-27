import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import type {
  CopyDocumentRequest,
  DocumentDetail,
  DocumentDownloadResponse,
  DocumentARanger,
  DocumentSource,
  DocumentSummary,
  NoticeRattrapageResponse,
  RangementRattrapageResponse,
  UpdateDocumentRequest,
} from '@ordo/shared-types';
import { PrismaService } from '../prisma/prisma.service';
import { DemarchesService } from '../demarches/demarches.service';
import { DoublonsService } from '../doublons/doublons.service';
import { NoticesService } from '../notices/notices.service';
import { RangementsService } from '../rangements/rangements.service';
import {
  buildDocumentPreviewJpeg,
  previewStorageKey,
} from '../reading/document-preview-image';
import { DocumentReadingService } from '../reading/document-reading.service';
import { ReadingNoticesService } from '../reading/reading-notices.service';
import { StorageService } from '../storage/storage.service';
import {
  rangementMark,
  toDocumentSummary,
  type DocumentRow,
} from './document-summary';

const MAX_BYTES = 20 * 1024 * 1024;
const ALLOWED_MIME = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

export type UploadFile = {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
};

@Injectable()
export class DocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly reading: DocumentReadingService,
    private readonly notices: NoticesService,
    private readonly readingNotices: ReadingNoticesService,
    private readonly rangements: RangementsService,
    private readonly demarches: DemarchesService,
    private readonly doublons: DoublonsService,
  ) {}

  async upload(
    ownerId: string,
    file: UploadFile | undefined,
    title?: string,
    folderId?: string,
    source: DocumentSource = 'manuel',
    boiteId?: string,
  ): Promise<DocumentSummary> {
    if (!file || !file.buffer?.length) {
      throw new BadRequestException('file is required');
    }
    if (file.size > MAX_BYTES) {
      throw new BadRequestException('file exceeds 20MB limit');
    }
    if (!ALLOWED_MIME.has(file.mimetype)) {
      throw new BadRequestException('unsupported file type');
    }

    const id = randomUUID();
    const storageKey = `users/${ownerId}/documents/${id}`;
    const safeName = sanitizeFilename(file.originalname);
    const documentTitle = (title?.trim() || stripExtension(safeName)).trim();
    if (!documentTitle) {
      throw new BadRequestException('title is required');
    }

    const targetFolderId = folderId?.trim() || null;
    if (targetFolderId) {
      await this.requireOwnedFolder(ownerId, targetFolderId);
    }

    const contentHash = hashBuffer(file.buffer);
    await this.storage.putObject(storageKey, file.buffer, file.mimetype);

    const document = await this.createOrCleanup(storageKey, () =>
      this.prisma.document.create({
        data: {
          id,
          ownerId,
          title: documentTitle,
          storageKey,
          contentHash,
          mimeType: file.mimetype,
          sizeBytes: file.size,
          originalFilename: safeName,
          folderId: targetFolderId,
          source,
          ...(boiteId ? { boiteId } : {}),
          // Non lu : openedAt reste null → pastille Nouveau et vue Non lus.
        },
      }),
    );
    this.reading.schedule(document.id);
    return toDocumentSummary(document);
  }

  /**
   * Document actif (hors Corbeille) avec la même empreinte fichier.
   * Sert au skip silencieux à l’import Boîte (#163).
   */
  async findActiveByContentHash(
    ownerId: string,
    contentHash: string,
  ): Promise<{ id: string } | null> {
    if (!contentHash) return null;
    return this.prisma.document.findFirst({
      where: { ownerId, contentHash, deletedAt: null },
      select: { id: true },
    });
  }

  /**
   * Dépose un PDF déjà produit (Outils Signer / Compresser) comme nouveau Document.
   * Même Emplacement que la source si fourni ; Non lu ; pipeline lecture.
   */
  async createFromBuffer(
    ownerId: string,
    input: {
      buffer: Buffer;
      title: string;
      originalFilename: string;
      folderId: string | null;
      mimeType?: string;
    },
  ): Promise<DocumentSummary> {
    const mimeType = input.mimeType ?? 'application/pdf';
    if (input.buffer.length === 0) {
      throw new BadRequestException('file is required');
    }
    if (input.buffer.length > MAX_BYTES) {
      throw new BadRequestException('file exceeds 20MB limit');
    }
    if (!ALLOWED_MIME.has(mimeType)) {
      throw new BadRequestException('unsupported file type');
    }

    const documentTitle = input.title.trim();
    if (!documentTitle) {
      throw new BadRequestException('title is required');
    }
    if (input.folderId) {
      await this.requireOwnedFolder(ownerId, input.folderId);
    }

    const id = randomUUID();
    const storageKey = `users/${ownerId}/documents/${id}`;
    const safeName = sanitizeFilename(input.originalFilename);

    const contentHash = hashBuffer(input.buffer);
    await this.storage.putObject(storageKey, input.buffer, mimeType);

    const document = await this.createOrCleanup(storageKey, () =>
      this.prisma.document.create({
        data: {
          id,
          ownerId,
          title: documentTitle,
          storageKey,
          contentHash,
          mimeType,
          sizeBytes: input.buffer.length,
          originalFilename: safeName,
          folderId: input.folderId,
          source: 'manuel',
        },
      }),
    );
    this.reading.schedule(document.id);
    return toDocumentSummary(document);
  }

  async list(ownerId: string, location?: string): Promise<DocumentSummary[]> {
    if (location !== undefined && location !== 'root') {
      throw new BadRequestException('location must be "root"');
    }
    const documents = await this.prisma.document.findMany({
      where: {
        ownerId,
        deletedAt: null,
        ...(location === 'root' ? { folderId: null } : {}),
      },
      include: rangementMark,
      orderBy: { createdAt: 'desc' },
    });
    return documents.map((d) => toDocumentSummary(d));
  }

  /** Documents avec ≥ 1 Alerte ouverte — vue « À vérifier » / « À votre attention ». */
  async listAVerifier(ownerId: string): Promise<DocumentSummary[]> {
    const documents = await this.prisma.document.findMany({
      where: {
        ownerId,
        deletedAt: null,
        alertes: { some: { dismissedAt: null } },
      },
      include: rangementMark,
      orderBy: { createdAt: 'desc' },
    });
    return documents.map((d) => toDocumentSummary(d));
  }

  /** Documents dont la fiche n'a pas été ouverte — vue « Non lus », tous les Emplacements. */
  async listNonLus(ownerId: string): Promise<DocumentSummary[]> {
    const documents = await this.prisma.document.findMany({
      where: { ownerId, deletedAt: null, openedAt: null },
      include: rangementMark,
      orderBy: { createdAt: 'desc' },
    });
    return documents.map((d) => toDocumentSummary(d));
  }

  /** Ouvrir la fiche retire le Document de « Non lus ». Idempotent. */
  async markOpened(
    ownerId: string,
    documentId: string,
  ): Promise<DocumentDetail> {
    await this.requireOwnedActive(ownerId, documentId);
    await this.prisma.document.updateMany({
      where: { id: documentId, ownerId, deletedAt: null, openedAt: null },
      data: { openedAt: new Date() },
    });
    return this.get(ownerId, documentId);
  }

  /** Documents à la racine avec un rangement proposé, ni accepté ni écarté. */
  async listARanger(ownerId: string): Promise<DocumentARanger[]> {
    const documents = await this.prisma.document.findMany({
      where: {
        ownerId,
        deletedAt: null,
        folderId: null,
        rangement: { is: { dismissedAt: null } },
      },
      include: rangementMark,
      orderBy: { createdAt: 'desc' },
    });
    const proposed = new Map(
      (await this.rangements.listOpen(ownerId)).map((row) => [
        row.documentId,
        row.rangement,
      ]),
    );
    return documents.flatMap((document) => {
      const rangement = proposed.get(document.id);
      if (!rangement) return [];
      return [{ ...toDocumentSummary(document), rangement }];
    });
  }

  async get(ownerId: string, documentId: string): Promise<DocumentDetail> {
    const document = await this.requireOwnedActive(ownerId, documentId);
    const [notice, rangement, possibleDoublon, demarches] = await Promise.all([
      this.notices.findForDocument(ownerId, documentId),
      this.rangements.findForDocument(ownerId, documentId),
      this.doublons.findForDocument(ownerId, documentId),
      this.demarches.listForDocument(ownerId, documentId),
    ]);
    const demarcheSuggestions = await this.demarches.suggestForDocument(
      ownerId,
      documentId,
      notice,
      document.title,
    );
    return {
      ...toDocumentSummary(document),
      notice,
      rangement,
      possibleDoublon,
      demarches,
      demarcheSuggestions,
    };
  }

  /** Accepte le rangement proposé : crée les Folders manquants et déplace le Document. */
  async ranger(ownerId: string, documentId: string): Promise<DocumentDetail> {
    await this.requireOwnedActive(ownerId, documentId);
    await this.rangements.accept(ownerId, documentId);
    return this.get(ownerId, documentId);
  }

  /** Écarte le rangement proposé. Le Document reste à la racine. */
  async ecarterRangement(
    ownerId: string,
    documentId: string,
  ): Promise<DocumentDetail> {
    await this.requireOwnedActive(ownerId, documentId);
    await this.rangements.dismiss(ownerId, documentId);
    return this.get(ownerId, documentId);
  }

  /** « Ce n’est pas un doublon » — retire le bandeau. */
  async ecarterDoublon(
    ownerId: string,
    documentId: string,
  ): Promise<DocumentDetail> {
    await this.requireOwnedActive(ownerId, documentId);
    await this.doublons.ecarter(ownerId, documentId);
    return this.get(ownerId, documentId);
  }

  async update(
    ownerId: string,
    documentId: string,
    dto: UpdateDocumentRequest,
  ): Promise<DocumentSummary> {
    if (
      dto.favori === undefined &&
      dto.folderId === undefined &&
      dto.title === undefined
    ) {
      throw new BadRequestException('favori, folderId or title is required');
    }
    const current = await this.requireOwnedActive(ownerId, documentId);
    if (dto.folderId) {
      await this.requireOwnedFolder(ownerId, dto.folderId);
    }
    const title = dto.title !== undefined ? dto.title.trim() : undefined;
    if (dto.title !== undefined && !title) {
      throw new BadRequestException('title is required');
    }

    const document = await this.prisma.document.update({
      where: { id: documentId },
      data: {
        ...(dto.favori !== undefined ? { favori: dto.favori } : {}),
        ...(dto.folderId !== undefined ? { folderId: dto.folderId } : {}),
        ...(title !== undefined ? { title } : {}),
      },
    });
    if (dto.folderId !== undefined && dto.folderId !== current.folderId) {
      await this.rangements.dismissOnMove(documentId);
    }
    return toDocumentSummary(document);
  }

  /**
   * Nouveau Document à l'emplacement cible, avec ses propres octets.
   * Garde titre et statut de lecture ; ni favori, ni Alertes, ni Démarches.
   */
  async copy(
    ownerId: string,
    documentId: string,
    dto: CopyDocumentRequest,
  ): Promise<DocumentSummary> {
    const source = await this.requireOwnedActive(ownerId, documentId);
    if (dto.folderId) {
      await this.requireOwnedFolder(ownerId, dto.folderId);
    }

    const id = randomUUID();
    const storageKey = `users/${ownerId}/documents/${id}`;
    await this.storage.copyObject(source.storageKey, storageKey);
    try {
      await this.storage.copyObject(
        previewStorageKey(source.storageKey),
        previewStorageKey(storageKey),
      );
    } catch {
      /* aperçu absent : la grille le posera à la demande */
    }

    const document = await this.createOrCleanup(storageKey, () =>
      this.prisma.document.create({
        data: {
          id,
          ownerId,
          title: source.title,
          readingStatus: source.readingStatus,
          storageKey,
          mimeType: source.mimeType,
          sizeBytes: source.sizeBytes,
          originalFilename: source.originalFilename,
          folderId: dto.folderId,
          source: 'manuel',
        },
      }),
    );
    await this.reading.copyPages(source.id, document.id);
    await this.notices.copy(ownerId, source.id, document.id);
    if (source.readingStatus === 'en_analyse') {
      this.reading.schedule(document.id);
    }
    return toDocumentSummary(document);
  }

  /** Documents prêts sans Notice : ceux que le rattrapage peut encore décrire. */
  async listSansNotice(ownerId: string): Promise<DocumentSummary[]> {
    const documents = await this.prisma.document.findMany({
      where: {
        ownerId,
        deletedAt: null,
        readingStatus: 'pret',
        notice: null,
      },
      orderBy: { updatedAt: 'desc' },
    });
    return documents.map((document) => toDocumentSummary(document));
  }

  /** Documents prêts qui ont une Notice : ceux qu'on peut comparer. */
  async listAvecNotice(ownerId: string): Promise<DocumentSummary[]> {
    const documents = await this.prisma.document.findMany({
      where: {
        ownerId,
        deletedAt: null,
        readingStatus: 'pret',
        notice: { isNot: null },
      },
      orderBy: { title: 'asc' },
    });
    return documents.map((document) => toDocumentSummary(document));
  }

  /**
   * Pose une Notice absente. Le Document reste prêt ; la fiche suit jusqu'à l'arrivée.
   * Refuse s'il n'est pas prêt, ou s'il a déjà une Notice.
   */
  async decrire(ownerId: string, documentId: string): Promise<DocumentDetail> {
    const document = await this.requireOwnedActive(ownerId, documentId);
    if (document.readingStatus !== 'pret') {
      throw new ConflictException('Document is not pret');
    }
    const existing = await this.notices.findForDocument(ownerId, documentId);
    if (existing) {
      throw new ConflictException('Document already has a Notice');
    }
    this.readingNotices.schedule(documentId, true);
    return this.get(ownerId, documentId);
  }

  /**
   * Remplace la Notice d'un Document prêt qui en a déjà une.
   * Le statut et les Alertes ne changent pas. Un fait ignoré peut revenir.
   */
  async redecrire(
    ownerId: string,
    documentId: string,
  ): Promise<DocumentDetail> {
    const document = await this.requireOwnedActive(ownerId, documentId);
    if (document.readingStatus !== 'pret') {
      throw new ConflictException('Document is not pret');
    }
    const existing = await this.notices.findForDocument(ownerId, documentId);
    if (!existing) {
      throw new ConflictException('Document has no Notice');
    }
    this.readingNotices.schedule(documentId, true);
    return this.get(ownerId, documentId);
  }

  /** Retire un fait. La Notice reste, même sans fait. */
  async ignorerFait(
    ownerId: string,
    documentId: string,
    factId: string,
  ): Promise<DocumentDetail> {
    await this.requireOwnedActive(ownerId, documentId);
    await this.notices.ignoreFact(ownerId, documentId, factId);
    return this.get(ownerId, documentId);
  }

  /** Prêts à la racine, avec Notice, sans proposition (écartée ou non). */
  async listSansRangement(ownerId: string): Promise<DocumentSummary[]> {
    const ids = await this.rangements.eligibleIds(ownerId);
    if (ids.length === 0) return [];
    const documents = await this.prisma.document.findMany({
      where: { ownerId, id: { in: ids }, deletedAt: null },
      orderBy: { updatedAt: 'desc' },
    });
    return documents.map((document) => toDocumentSummary(document));
  }

  /** Lance une proposition pour chaque Document éligible. Répond tout de suite. */
  async rattraperRangements(
    ownerId: string,
  ): Promise<RangementRattrapageResponse> {
    return { started: await this.rangements.catchUp(ownerId) };
  }

  /** Lance une Notice pour chaque Document prêt qui n'en a pas encore. */
  async rattraperNotices(ownerId: string): Promise<NoticeRattrapageResponse> {
    const pending = await this.listSansNotice(ownerId);
    for (const document of pending) {
      this.readingNotices.schedule(document.id);
    }
    return { started: pending.length };
  }

  /**
   * Relance la lecture d'un Document encore `illisible` (ex. scan avant l'OCR PDF).
   * Verrou en base : un second appel pendant `en_analyse` ne planifie rien (409).
   */
  async reread(ownerId: string, documentId: string): Promise<DocumentSummary> {
    await this.requireOwnedActive(ownerId, documentId);
    const claimed = await this.prisma.document.updateMany({
      where: {
        id: documentId,
        ownerId,
        deletedAt: null,
        readingStatus: 'illisible',
      },
      data: { readingStatus: 'en_analyse' },
    });
    if (claimed.count === 0) {
      throw new ConflictException('Document is not illisible');
    }
    this.reading.schedule(documentId);
    return this.get(ownerId, documentId);
  }

  /** Soft-delete (ADR 003) : favori, Alertes et Emplacement sont gardés pour la restauration. */
  async remove(ownerId: string, documentId: string): Promise<void> {
    await this.requireOwnedActive(ownerId, documentId);
    await this.prisma.document.update({
      where: { id: documentId },
      data: { deletedAt: new Date() },
    });
  }

  /**
   * Métadonnées de téléchargement : chemin API sessionné (via proxy web `/ordo-api`),
   * pas d’URL MinIO — sinon le téléphone ne peut pas joindre 127.0.0.1:9000.
   */
  async download(
    ownerId: string,
    documentId: string,
  ): Promise<DocumentDownloadResponse> {
    await this.requireOwnedActive(ownerId, documentId);
    const expiresAt = new Date(Date.now() + 60_000);
    return {
      url: `documents/${documentId}/fichier`,
      expiresAt: expiresAt.toISOString(),
    };
  }

  /** Octets pour aperçu / téléchargement — propriétaire vérifié. */
  async readFile(
    ownerId: string,
    documentId: string,
  ): Promise<{
    buffer: Buffer;
    mimeType: string;
    originalFilename: string;
  }> {
    const document = await this.requireOwnedActive(ownerId, documentId);
    const buffer = await this.storage.getObject(document.storageKey);
    return {
      buffer,
      mimeType: document.mimeType,
      originalFilename: document.originalFilename,
    };
  }

  /**
   * Miniature JPEG (page 1 / image). Propriétaire vérifié.
   * Si absente (docs anciens), la génère une fois puis la stocke.
   */
  async readPreview(
    ownerId: string,
    documentId: string,
  ): Promise<{ buffer: Buffer; mimeType: string }> {
    const document = await this.requireOwnedActive(ownerId, documentId);
    const key = previewStorageKey(document.storageKey);
    try {
      const buffer = await this.storage.getObject(key);
      return { buffer, mimeType: 'image/jpeg' };
    } catch {
      /* génère à la demande */
    }
    const source = await this.storage.getObject(document.storageKey);
    const jpeg = await buildDocumentPreviewJpeg(source, document.mimeType);
    if (!jpeg) {
      throw new NotFoundException('Preview not available');
    }
    await this.storage.putObject(key, jpeg, 'image/jpeg');
    return { buffer: jpeg, mimeType: 'image/jpeg' };
  }

  private async requireOwnedActive(
    ownerId: string,
    documentId: string,
  ): Promise<DocumentRow & { storageKey: string }> {
    const document = await this.prisma.document.findFirst({
      where: { id: documentId, ownerId, deletedAt: null },
    });
    if (!document) {
      throw new NotFoundException('Document not found');
    }
    return document;
  }

  private async requireOwnedFolder(
    ownerId: string,
    folderId: string,
  ): Promise<void> {
    const folder = await this.prisma.folder.findFirst({
      where: { id: folderId, ownerId },
      select: { id: true },
    });
    if (!folder) {
      throw new NotFoundException('Folder not found');
    }
  }

  /** L'objet est déjà écrit : si Postgres échoue, on le retire pour ne pas laisser d'orphelin. */
  private async createOrCleanup(
    storageKey: string,
    create: () => Promise<DocumentRow>,
  ): Promise<DocumentRow> {
    try {
      return await create();
    } catch (error) {
      try {
        await this.storage.deleteObject(storageKey);
        await this.storage.deleteObject(previewStorageKey(storageKey));
      } catch {
        // best-effort
      }
      throw error;
    }
  }
}

function hashBuffer(buffer: Buffer): string {
  return createHash('sha256').update(buffer).digest('hex');
}

function sanitizeFilename(name: string): string {
  const base = name.replace(/[/\\]/g, '').trim();
  return base.slice(0, 200) || 'document';
}

function stripExtension(name: string): string {
  return name.replace(/\.[^.]+$/, '');
}
