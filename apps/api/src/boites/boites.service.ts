import {
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type {
  BoiteAutorisation,
  BoiteReleve,
  BoiteStatus,
} from '@ordo/shared-types';
import { DocumentsService } from '../documents/documents.service';
import { PrismaService } from '../prisma/prisma.service';
import { BOITE_CONFIG, type BoiteSettings } from './boite.tokens';
import {
  openToken,
  readBoiteState,
  sealToken,
  signBoiteState,
} from './boite-seal';
import { isAllowedMime } from './gmail-parts';
import { GmailOAuth, GmailOAuthError } from './gmail-oauth';

export type BoiteRetour =
  { ok: true } | { ok: false; raison: 'etat' | 'echange' | 'refus' };

const MESSAGE_BATCH = 50;
const MAX_BYTES = 20 * 1024 * 1024;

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

  async status(ownerId: string): Promise<BoiteStatus> {
    if (!this.config) return { disponible: false, email: null };
    const boite = await this.prisma.boite.findUnique({
      where: { ownerId },
      select: { email: true },
    });
    return { disponible: true, email: boite?.email ?? null };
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
   * `userId` vient de la session, et doit être celui signé dans `state`.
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
      await this.prisma.boite.upsert({
        where: { ownerId: userId },
        create: {
          ownerId: userId,
          email,
          refreshTokenCipher: sealToken(tokens.refreshToken, this.config.key),
        },
        update: {
          email,
          refreshTokenCipher: sealToken(tokens.refreshToken, this.config.key),
        },
      });
      return { ok: true };
    } catch (error: unknown) {
      if (error instanceof GmailOAuthError)
        return { ok: false, raison: 'echange' };
      throw error;
    }
  }

  /**
   * Lit les messages avec pièce jointe. Dépose les PDF/images à la racine.
   * Ne modifie pas Gmail. Les messages déjà vus sont ignorés.
   */
  async relever(ownerId: string): Promise<BoiteReleve> {
    if (!this.config) {
      throw new ServiceUnavailableException('Gmail is not configured');
    }
    const boite = await this.prisma.boite.findUnique({ where: { ownerId } });
    if (!boite) throw new NotFoundException('Boite not connected');

    const refreshToken = openToken(boite.refreshTokenCipher, this.config.key);
    let accessToken: string;
    try {
      accessToken = await this.gmail.refreshAccessToken(
        this.config,
        refreshToken,
      );
    } catch (error: unknown) {
      if (error instanceof GmailOAuthError) {
        throw new ServiceUnavailableException('Gmail token expired');
      }
      throw error;
    }

    const ids = await this.gmail.listMessageIds(accessToken, MESSAGE_BATCH);
    const seen = await this.prisma.boiteMessage.findMany({
      where: { ownerId, gmailMessageId: { in: ids } },
      select: { gmailMessageId: true },
    });
    const seenSet = new Set(seen.map((s) => s.gmailMessageId));
    const fresh = ids.filter((id) => !seenSet.has(id));

    let imported = 0;
    for (const messageId of fresh) {
      imported += await this.importMessage(ownerId, accessToken, messageId);
      await this.prisma.boiteMessage.create({
        data: { ownerId, gmailMessageId: messageId },
      });
    }
    return { imported, messages: fresh.length };
  }

  private async importMessage(
    ownerId: string,
    accessToken: string,
    messageId: string,
  ): Promise<number> {
    let count = 0;
    let attachments;
    try {
      attachments = await this.gmail.messageAttachments(accessToken, messageId);
    } catch (error: unknown) {
      this.logger.warn(
        `Gmail message ${messageId}: ${error instanceof Error ? error.constructor.name : 'Error'}`,
      );
      return 0;
    }
    for (const att of attachments) {
      if (!isAllowedMime(att.mimeType)) continue;
      if (att.size > MAX_BYTES) continue;
      try {
        const buffer = await this.gmail.downloadAttachment(
          accessToken,
          messageId,
          att.attachmentId,
        );
        if (buffer.length === 0 || buffer.length > MAX_BYTES) continue;
        await this.documents.upload(
          ownerId,
          {
            originalname: att.filename,
            mimetype: att.mimeType,
            size: buffer.length,
            buffer,
          },
          undefined,
          undefined,
          'gmail',
        );
        count += 1;
      } catch (error: unknown) {
        this.logger.warn(
          `Gmail attachment ${att.filename}: ${error instanceof Error ? error.constructor.name : 'Error'}`,
        );
      }
    }
    return count;
  }

  async disconnect(ownerId: string): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.boiteMessage.deleteMany({ where: { ownerId } }),
      this.prisma.boite.deleteMany({ where: { ownerId } }),
    ]);
  }
}
