import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type {
  DocumentDownloadResponse,
  DocumentSummary,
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

    await this.storage.putObject(storageKey, file.buffer, file.mimetype);

    try {
      const document = await this.prisma.document.create({
        data: {
          id,
          ownerId,
          title: documentTitle,
          storageKey,
          mimeType: file.mimetype,
          sizeBytes: file.size,
          originalFilename: safeName,
        },
      });
      return this.toSummary(document);
    } catch (error) {
      try {
        await this.storage.deleteObject(storageKey);
      } catch {
        // best-effort: avoid leaving an orphan if Postgres insert failed
      }
      throw error;
    }
  }

  async list(ownerId: string): Promise<DocumentSummary[]> {
    const documents = await this.prisma.document.findMany({
      where: { ownerId, deletedAt: null },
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
    await this.requireOwnedActive(ownerId, documentId);
    const document = await this.prisma.document.update({
      where: { id: documentId },
      data: { favori: dto.favori },
    });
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
  ): Promise<{
    id: string;
    title: string;
    readingStatus: 'en_analyse' | 'pret' | 'illisible';
    favori: boolean;
    mimeType: string;
    sizeBytes: number;
    originalFilename: string;
    storageKey: string;
    createdAt: Date;
    updatedAt: Date;
  }> {
    const document = await this.prisma.document.findFirst({
      where: { id: documentId, ownerId, deletedAt: null },
    });
    if (!document) {
      throw new NotFoundException('Document not found');
    }
    return document;
  }

  private toSummary(document: {
    id: string;
    title: string;
    readingStatus: 'en_analyse' | 'pret' | 'illisible';
    favori: boolean;
    mimeType: string;
    sizeBytes: number;
    originalFilename: string;
    createdAt: Date;
    updatedAt: Date;
  }): DocumentSummary {
    return {
      id: document.id,
      title: document.title,
      readingStatus: document.readingStatus,
      favori: document.favori,
      mimeType: document.mimeType,
      sizeBytes: document.sizeBytes,
      originalFilename: document.originalFilename,
      createdAt: document.createdAt.toISOString(),
      updatedAt: document.updatedAt.toISOString(),
    };
  }
}

function sanitizeFilename(name: string): string {
  const base = name.replace(/[/\\]/g, '').trim();
  return base.slice(0, 200) || 'document';
}

function stripExtension(name: string): string {
  return name.replace(/\.[^.]+$/, '');
}
