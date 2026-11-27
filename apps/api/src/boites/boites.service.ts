import {
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import type {
  BoiteAutorisation,
  BoiteList,
  BoiteReleve,
  BoiteSummary,
  UpdateBoiteRequest,
} from '@ordo/shared-types';
import {
  rangementMark,
  toDocumentSummary,
} from '../documents/document-summary';
import { DocumentsService } from '../documents/documents.service';
import { PrismaService } from '../prisma/prisma.service';
import { BOITE_CONFIG, type BoiteSettings } from './boite.tokens';
import {
  openToken,
  readBoiteState,
  sealToken,
  signBoiteState,
} from './boite-seal';
import { shouldImportAttachment } from './gmail-parts';
import { GmailOAuth, GmailOAuthError } from './gmail-oauth';

export type BoiteRetour =
  { ok: true } | { ok: false; raison: 'etat' | 'echange' | 'refus' };

const MESSAGE_BATCH = 50;
const MAX_BYTES = 20 * 1024 * 1024;
const RECENT_MAIL = 5;

@Injectable()
export class BoitesService {
  private readonly logger = new Logger(BoitesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly gmail: GmailOAuth,
    private readonly documents: DocumentsService,
    @Inject(BOITE_CONFIG) private readonly settings: BoiteSettings,
  ) {}

  private get config() {
    return this.settings.config;
  }

  async list(ownerId: string): Promise<BoiteList> {
    if (!this.config) return { disponible: false, boites: [] };
    const rows = await this.prisma.boite.findMany({
      where: { ownerId },
      orderBy: { connectedAt: 'asc' },
      select: {
        id: true,
        email: true,
        connectedAt: true,
        lastReleveAt: true,
        folderId: true,
        folder: { select: { name: true } },
      },
    });
    const boites = await Promise.all(
      rows.map((row) => this.toSummary(ownerId, row)),
    );
    return { disponible: true, boites };
  }

  authorize(ownerId: string): BoiteAutorisation {
    if (!this.config) {
      throw new ServiceUnavailableException('Gmail is not configured');
    }
    const state = signBoiteState(ownerId, this.config.key);
    return { url: this.gmail.authorizeUrl(this.config, state) };
  }

  /**
   * Termine le retour Google. Le jeton n'est pas renvoyé.
   * Même adresse → met à jour le jeton ; nouvelle adresse → nouvelle Boîte.
   */
  async complete(
    userId: string | null,
    query: { code?: string; state?: string; error?: string },
  ): Promise<BoiteRetour> {
    if (!this.config || !userId) return { ok: false, raison: 'etat' };
    if (query.error) return { ok: false, raison: 'refus' };
    if (!query.code || !query.state) return { ok: false, raison: 'etat' };
    if (readBoiteState(query.state, this.config.key) !== userId) {
      return { ok: false, raison: 'etat' };
    }
    try {
      const tokens = await this.gmail.exchange(this.config, query.code);
      const email = await this.gmail.profileEmail(tokens.accessToken);
      const cipher = sealToken(tokens.refreshToken, this.config.key);
      const boite = await this.prisma.boite.upsert({
        where: {
          ownerId_email: { ownerId: userId, email },
        },
        create: {
          ownerId: userId,
          email,
          refreshTokenCipher: cipher,
        },
        update: {
          refreshTokenCipher: cipher,
        },
      });
      // Messages vus orphelins (après disconnect) : rattacher à la Boîte recréée.
      await this.prisma.boiteMessage.updateMany({
        where: { ownerId: userId, email, boiteId: null },
        data: { boiteId: boite.id },
      });
      return { ok: true };
    } catch (error: unknown) {
      if (error instanceof GmailOAuthError)
        return { ok: false, raison: 'echange' };
      throw error;
    }
  }

  /**
   * Lit les messages avec pièce jointe. Dépose PDF/images dans le Folder
   * lié (ou à la racine). Ne modifie pas Gmail.
   */
  async relever(ownerId: string, boiteId: string): Promise<BoiteReleve> {
    if (!this.config) {
      throw new ServiceUnavailableException('Gmail is not configured');
    }
    const boite = await this.requireOwnedBoite(ownerId, boiteId);

    const refreshToken = openToken(boite.refreshTokenCipher, this.config.key);
    let accessToken: string;
    try {
      accessToken = await this.gmail.refreshAccessToken(
        this.config,
        refreshToken,
      );
    } catch (error: unknown) {
      if (error instanceof GmailOAuthError) {
        throw new ServiceUnavailableException(
          'Session Gmail expirée — reconnectez cette adresse.',
        );
      }
      throw error;
    }

    const ids = await this.gmail.listMessageIds(accessToken, MESSAGE_BATCH);
    const email = boite.email;
    const seen = await this.prisma.boiteMessage.findMany({
      where: { ownerId, email, gmailMessageId: { in: ids } },
      select: { gmailMessageId: true },
    });
    const seenSet = new Set(seen.map((s) => s.gmailMessageId));
    const fresh = ids.filter((id) => !seenSet.has(id));

    const targetFolderId = boite.folderId;
    let imported = 0;
    let skippedDuplicates = 0;
    let skippedDuplicateDocumentId: string | null = null;
    for (const messageId of fresh) {
      const result = await this.importMessage(
        ownerId,
        boiteId,
        accessToken,
        messageId,
        targetFolderId,
      );
      imported += result.imported;
      skippedDuplicates += result.skippedDuplicates;
      if (!skippedDuplicateDocumentId && result.skippedDuplicateDocumentId) {
        skippedDuplicateDocumentId = result.skippedDuplicateDocumentId;
      }
      await this.prisma.boiteMessage.create({
        data: { ownerId, email, boiteId, gmailMessageId: messageId },
      });
    }
    await this.prisma.boite.update({
      where: { id: boiteId },
      data: { lastReleveAt: new Date() },
    });
    return {
      imported,
      messages: fresh.length,
      skippedDuplicates,
      skippedDuplicateDocumentId,
    };
  }

  async updateFolder(
    ownerId: string,
    boiteId: string,
    dto: UpdateBoiteRequest,
  ): Promise<BoiteSummary> {
    await this.requireOwnedBoite(ownerId, boiteId);
    const folderId =
      dto.folderId === null || dto.folderId === undefined
        ? null
        : dto.folderId.trim() || null;
    if (folderId) {
      const folder = await this.prisma.folder.findFirst({
        where: { id: folderId, ownerId },
        select: { id: true },
      });
      if (!folder) throw new NotFoundException('Folder not found');
    }
    const updated = await this.prisma.boite.update({
      where: { id: boiteId },
      data: { folderId },
      select: {
        id: true,
        email: true,
        connectedAt: true,
        lastReleveAt: true,
        folderId: true,
        folder: { select: { name: true } },
      },
    });
    return this.toSummary(ownerId, updated);
  }

  async disconnect(ownerId: string, boiteId: string): Promise<void> {
    await this.requireOwnedBoite(ownerId, boiteId);
    // Les BoiteMessage restent (email + gmailMessageId) : un Relever après
    // reconnexion ne réimporte pas. SetNull sur boiteId via la FK.
    await this.prisma.boite.delete({ where: { id: boiteId } });
  }

  private async requireOwnedBoite(ownerId: string, boiteId: string) {
    const boite = await this.prisma.boite.findFirst({
      where: { id: boiteId, ownerId },
    });
    if (!boite) throw new NotFoundException('Boite not found');
    return boite;
  }

  private async toSummary(
    ownerId: string,
    row: {
      id: string;
      email: string;
      connectedAt: Date;
      lastReleveAt: Date | null;
      folderId: string | null;
      folder: { name: string } | null;
    },
  ): Promise<BoiteSummary> {
    const mailWhere = {
      ownerId,
      boiteId: row.id,
      source: 'gmail' as const,
      deletedAt: null,
    };
    const [mailDocumentCount, recentRows] = await Promise.all([
      this.prisma.document.count({ where: mailWhere }),
      this.prisma.document.findMany({
        where: mailWhere,
        orderBy: { createdAt: 'desc' },
        take: RECENT_MAIL,
        include: rangementMark,
      }),
    ]);
    return {
      id: row.id,
      email: row.email,
      connectedAt: row.connectedAt.toISOString(),
      lastReleveAt: row.lastReleveAt ? row.lastReleveAt.toISOString() : null,
      folderId: row.folderId,
      folderName: row.folder?.name ?? null,
      mailDocumentCount,
      recentMail: recentRows.map(toDocumentSummary),
    };
  }

  private async importMessage(
    ownerId: string,
    boiteId: string,
    accessToken: string,
    messageId: string,
    folderId: string | null,
  ): Promise<{
    imported: number;
    skippedDuplicates: number;
    skippedDuplicateDocumentId: string | null;
  }> {
    let imported = 0;
    let skippedDuplicates = 0;
    let skippedDuplicateDocumentId: string | null = null;
    let attachments;
    try {
      attachments = await this.gmail.messageAttachments(accessToken, messageId);
    } catch (error: unknown) {
      this.logger.warn(
        `Gmail message ${messageId}: ${error instanceof Error ? error.constructor.name : 'Error'}`,
      );
      return {
        imported: 0,
        skippedDuplicates: 0,
        skippedDuplicateDocumentId: null,
      };
    }
    for (const att of attachments) {
      if (!shouldImportAttachment(att)) continue;
      if (att.size > MAX_BYTES) continue;
      try {
        const buffer = await this.gmail.downloadAttachment(
          accessToken,
          messageId,
          att.attachmentId,
        );
        if (buffer.length === 0 || buffer.length > MAX_BYTES) continue;
        // Re-vérifie avec la taille réelle (Gmail peut sous-déclarer).
        if (!shouldImportAttachment({ ...att, size: buffer.length })) continue;
        const contentHash = hashBuffer(buffer);
        const existing = await this.documents.findActiveByContentHash(
          ownerId,
          contentHash,
        );
        if (existing) {
          skippedDuplicates += 1;
          if (!skippedDuplicateDocumentId) {
            skippedDuplicateDocumentId = existing.id;
          }
          continue;
        }
        await this.documents.upload(
          ownerId,
          {
            originalname: att.filename,
            mimetype: att.mimeType,
            size: buffer.length,
            buffer,
          },
          undefined,
          folderId ?? undefined,
          'gmail',
          boiteId,
        );
        imported += 1;
      } catch (error: unknown) {
        this.logger.warn(
          `Gmail attachment ${att.filename}: ${error instanceof Error ? error.constructor.name : 'Error'}`,
        );
      }
    }
    return { imported, skippedDuplicates, skippedDuplicateDocumentId };
  }
}

function hashBuffer(buffer: Buffer): string {
  return createHash('sha256').update(buffer).digest('hex');
}
