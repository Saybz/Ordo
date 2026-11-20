import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  CompressLevel,
  OutilDocumentResult,
  SignaturePlacement,
} from '@ordo/shared-types';
import { DocumentsService } from '../documents/documents.service';
import { PrismaService } from '../prisma/prisma.service';
import { SignaturesService } from '../signatures/signatures.service';
import { StorageService } from '../storage/storage.service';
import { compressPdf } from './compress-pdf';
import { stampSignatureOnPdf } from './stamp-signature';

const PDF_MIME = 'application/pdf';

@Injectable()
export class OutilsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly documents: DocumentsService,
    private readonly signatures: SignaturesService,
  ) {}

  async signer(
    ownerId: string,
    documentId: string,
    signatureId: string,
    placements: SignaturePlacement[],
  ): Promise<OutilDocumentResult> {
    const source = await this.requireOwnedPdf(ownerId, documentId);
    const signature = await this.signatures.readPng(ownerId, signatureId);

    let stamped: Buffer;
    try {
      stamped = await stampSignatureOnPdf(
        await this.storage.getObject(source.storageKey),
        signature.buffer,
        placements,
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'invalid placement';
      throw new BadRequestException(message);
    }

    const title = `${source.title} (signé)`.slice(0, 200);
    const document = await this.documents.createFromBuffer(ownerId, {
      buffer: stamped,
      title,
      originalFilename: withSuffix(source.originalFilename, '-signe'),
      folderId: source.folderId,
    });

    return {
      document,
      sizeBytesBefore: source.sizeBytes,
      sizeBytesAfter: stamped.length,
    };
  }

  async compresser(
    ownerId: string,
    documentId: string,
    level: CompressLevel,
  ): Promise<OutilDocumentResult> {
    const source = await this.requireOwnedPdf(ownerId, documentId);
    const sourceBytes = await this.storage.getObject(source.storageKey);

    let compressed: Buffer;
    try {
      compressed = await compressPdf(sourceBytes, level);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'compression failed';
      throw new BadRequestException(message);
    }

    if (compressed.length > 20 * 1024 * 1024) {
      throw new BadRequestException('compressed file exceeds 20MB limit');
    }
    if (compressed.length >= sourceBytes.length) {
      throw new BadRequestException(
        'Ce document ne peut pas être allégé davantage (déjà compact ou surtout texte).',
      );
    }

    const levelHint =
      level === 'peu' ? 'légère' : level === 'moyen' ? 'moyenne' : 'forte';
    const title = `${source.title} (compressé · ${levelHint})`.slice(0, 200);
    const document = await this.documents.createFromBuffer(ownerId, {
      buffer: compressed,
      title,
      originalFilename: withSuffix(source.originalFilename, '-compresse'),
      folderId: source.folderId,
    });

    return {
      document,
      sizeBytesBefore: source.sizeBytes,
      sizeBytesAfter: compressed.length,
    };
  }

  private async requireOwnedPdf(ownerId: string, documentId: string) {
    const document = await this.prisma.document.findFirst({
      where: { id: documentId, ownerId, deletedAt: null },
    });
    if (!document) {
      throw new NotFoundException('Document not found');
    }
    if (document.mimeType !== PDF_MIME) {
      throw new BadRequestException('Document must be a PDF');
    }
    return document;
  }
}

function withSuffix(filename: string, suffix: string): string {
  const safe = filename.replace(/[/\\]/g, '').trim() || 'document.pdf';
  if (safe.toLowerCase().endsWith('.pdf')) {
    return `${safe.slice(0, -4)}${suffix}.pdf`.slice(0, 200);
  }
  return `${safe}${suffix}.pdf`.slice(0, 200);
}
