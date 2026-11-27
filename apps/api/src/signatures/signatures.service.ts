import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { loadImage } from '@napi-rs/canvas';
import {
  signatureLimits,
  signaturePaths,
  type SignatureDownloadResponse,
  type SignatureSummary,
  type UpdateSignatureRequest,
} from '@ordo/shared-types';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';

export type SignatureUploadFile = {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
};

@Injectable()
export class SignaturesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async list(ownerId: string): Promise<SignatureSummary[]> {
    const rows = await this.prisma.signature.findMany({
      where: { ownerId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(toSummary);
  }

  async create(
    ownerId: string,
    file: SignatureUploadFile | undefined,
    label?: string,
  ): Promise<SignatureSummary> {
    if (!file || !file.buffer?.length) {
      throw new BadRequestException('file is required');
    }
    if (file.mimetype !== 'image/png') {
      throw new BadRequestException('signature must be image/png');
    }
    if (file.size > signatureLimits.maxBytes) {
      throw new BadRequestException('signature exceeds 2MB limit');
    }

    const count = await this.prisma.signature.count({ where: { ownerId } });
    if (count >= signatureLimits.maxPerUser) {
      throw new BadRequestException(
        `Au plus ${signatureLimits.maxPerUser} signatures par compte`,
      );
    }

    let width: number;
    let height: number;
    try {
      const image = await loadImage(file.buffer);
      width = Math.round(image.width);
      height = Math.round(image.height);
    } catch {
      throw new BadRequestException('invalid PNG image');
    }
    if (width < 1 || height < 1) {
      throw new BadRequestException('invalid PNG image');
    }

    const id = randomUUID();
    const storageKey = `users/${ownerId}/signatures/${id}`;
    const safeLabel = (
      label?.trim() ||
      stripExtension(file.originalname) ||
      'Signature'
    ).slice(0, 80);

    await this.storage.putObject(storageKey, file.buffer, 'image/png');

    try {
      const row = await this.prisma.signature.create({
        data: {
          id,
          ownerId,
          label: safeLabel,
          storageKey,
          mimeType: 'image/png',
          width,
          height,
        },
      });
      return toSummary(row);
    } catch (error) {
      try {
        await this.storage.deleteObject(storageKey);
      } catch {
        /* best-effort */
      }
      throw error;
    }
  }

  async update(
    ownerId: string,
    id: string,
    dto: UpdateSignatureRequest,
  ): Promise<SignatureSummary> {
    const row = await this.requireOwned(ownerId, id);
    const label = dto.label.trim();
    if (!label) {
      throw new BadRequestException('label is required');
    }
    const updated = await this.prisma.signature.update({
      where: { id: row.id },
      data: { label: label.slice(0, 80) },
    });
    return toSummary(updated);
  }

  async remove(ownerId: string, id: string): Promise<void> {
    const row = await this.requireOwned(ownerId, id);
    await this.prisma.signature.delete({ where: { id: row.id } });
    try {
      await this.storage.deleteObject(row.storageKey);
    } catch {
      /* best-effort */
    }
  }

  /**
   * Métadonnées : chemin API sessionné (via proxy web `/ordo-api`),
   * pas d’URL MinIO — sinon le navigateur ne joint pas `minio:9000`.
   */
  async download(
    ownerId: string,
    id: string,
  ): Promise<SignatureDownloadResponse> {
    await this.requireOwned(ownerId, id);
    const expiresAt = new Date(Date.now() + 60_000);
    return {
      url: signaturePaths.fichier(id),
      expiresAt: expiresAt.toISOString(),
    };
  }

  /** Octets PNG pour aperçu / pose (ownership vérifié). */
  async readPng(
    ownerId: string,
    id: string,
  ): Promise<{
    buffer: Buffer;
    width: number;
    height: number;
    label: string;
    mimeType: string;
  }> {
    const row = await this.requireOwned(ownerId, id);
    const buffer = await this.storage.getObject(row.storageKey);
    return {
      buffer,
      width: row.width,
      height: row.height,
      label: row.label,
      mimeType: row.mimeType,
    };
  }

  private async requireOwned(ownerId: string, id: string) {
    const row = await this.prisma.signature.findFirst({
      where: { id, ownerId },
    });
    if (!row) {
      throw new NotFoundException('Signature not found');
    }
    return row;
  }
}

function toSummary(row: {
  id: string;
  label: string;
  mimeType: string;
  width: number;
  height: number;
  createdAt: Date;
}): SignatureSummary {
  return {
    id: row.id,
    label: row.label,
    mimeType: row.mimeType,
    width: row.width,
    height: row.height,
    createdAt: row.createdAt.toISOString(),
  };
}

function stripExtension(name: string): string {
  return name
    .replace(/\.[^.]+$/, '')
    .replace(/[/\\]/g, '')
    .trim();
}
