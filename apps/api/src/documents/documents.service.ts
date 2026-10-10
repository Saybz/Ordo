import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type {
  CopyDocumentRequest,
  DocumentDownloadResponse,
  DocumentSummary,
  ReadingStatus,
  UpdateDocumentRequest,
} from '@ordo/shared-types';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';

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
  ) {}

  async upload(
    ownerId: string,
    file: UploadFile | undefined,
    title?: string,
    folderId?: string,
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

    await this.storage.putObject(storageKey, file.buffer, file.mimetype);

    const document = await this.createOrCleanup(storageKey, () =>
      this.prisma.document.create({
        data: {
          id,
          ownerId,
          title: documentTitle,
          storageKey,
          mimeType: file.mimetype,
          sizeBytes: file.size,
          originalFilename: safeName,
          folderId: targetFolderId,
        },
      }),
    );
    return this.toSummary(document);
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
      orderBy: { createdAt: 'desc' },
    });
    return documents.map((d) => this.toSummary(d));
  }

  /** Documents avec ≥ 1 Alerte ouverte — vue « À vérifier » / « À votre attention ». */
  async listAVerifier(ownerId: string): Promise<DocumentSummary[]> {
    const documents = await this.prisma.document.findMany({
      where: {
        ownerId,
        deletedAt: null,
        alertes: { some: { dismissedAt: null } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return documents.map((d) => this.toSummary(d));
  }

  async get(ownerId: string, documentId: string): Promise<DocumentSummary> {
    const document = await this.requireOwnedActive(ownerId, documentId);
    return this.toSummary(document);
  }

  async update(
    ownerId: string,
    documentId: string,
    dto: UpdateDocumentRequest,
  ): Promise<DocumentSummary> {
    if (dto.favori === undefined && dto.folderId === undefined) {
      throw new BadRequestException('favori or folderId is required');
    }
    await this.requireOwnedActive(ownerId, documentId);
    if (dto.folderId) {
      await this.requireOwnedFolder(ownerId, dto.folderId);
    }

    const document = await this.prisma.document.update({
      where: { id: documentId },
      data: {
        ...(dto.favori !== undefined ? { favori: dto.favori } : {}),
        ...(dto.folderId !== undefined ? { folderId: dto.folderId } : {}),
      },
    });
    return this.toSummary(document);
  }

  /**
   * Nouveau Document à l'emplacement cible, avec ses propres octets.
   * Garde titre et statut de lecture ; ni favori ni Alertes.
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
        },
      }),
    );
    return this.toSummary(document);
  }

  async download(
    ownerId: string,
    documentId: string,
  ): Promise<DocumentDownloadResponse> {
    const document = await this.requireOwnedActive(ownerId, documentId);
    const { url, expiresAt } = this.storage.presignGetObject(
      document.storageKey,
    );
    return {
      url,
      expiresAt: expiresAt.toISOString(),
    };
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
      } catch {
        // best-effort
      }
      throw error;
    }
  }

  private toSummary(document: DocumentRow): DocumentSummary {
    return {
      id: document.id,
      title: document.title,
      readingStatus: document.readingStatus,
      favori: document.favori,
      mimeType: document.mimeType,
      sizeBytes: document.sizeBytes,
      originalFilename: document.originalFilename,
      folderId: document.folderId,
      createdAt: document.createdAt.toISOString(),
      updatedAt: document.updatedAt.toISOString(),
    };
  }
}

type DocumentRow = {
  id: string;
  title: string;
  readingStatus: ReadingStatus;
  favori: boolean;
  mimeType: string;
  sizeBytes: number;
  originalFilename: string;
  folderId: string | null;
  createdAt: Date;
  updatedAt: Date;
};

function sanitizeFilename(name: string): string {
  const base = name.replace(/[/\\]/g, '').trim();
  return base.slice(0, 200) || 'document';
}

function stripExtension(name: string): string {
  return name.replace(/\.[^.]+$/, '');
}
