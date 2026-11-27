import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { BoitesService } from './boites.service';
import {
  openToken,
  readBoiteState,
  sealToken,
  signBoiteState,
} from './boite-seal';
import { GmailOAuthError } from './gmail-oauth';

const key = Buffer.alloc(32, 3);
const config = {
  key,
  clientId: 'client',
  clientSecret: 'secret',
  redirectUri: 'http://localhost:3001/boites/gmail/retour',
  webOrigin: 'http://localhost:3000',
};

describe('BoitesService', () => {
  const prisma = {
    boite: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      upsert: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    boiteMessage: {
      findMany: jest.fn(),
      create: jest.fn(),
      updateMany: jest.fn(),
      deleteMany: jest.fn(),
    },
    document: {
      count: jest.fn(),
      findMany: jest.fn(),
    },
    folder: {
      findFirst: jest.fn(),
    },
    $transaction: jest.fn((ops: unknown[]) =>
      Promise.all(ops as Promise<unknown>[]),
    ),
  };
  const gmail = {
    authorizeUrl: jest
      .fn()
      .mockReturnValue('https://accounts.google.com/start'),
    exchange: jest.fn(),
    profileEmail: jest.fn(),
    refreshAccessToken: jest.fn(),
    listMessageIds: jest.fn(),
    messageAttachments: jest.fn(),
    downloadAttachment: jest.fn(),
    createDraft: jest.fn(),
  };
  const documents = {
    upload: jest.fn(),
    findActiveByContentHash: jest.fn().mockResolvedValue(null),
    readFile: jest.fn(),
  };
  const service = new BoitesService(
    prisma as never,
    gmail as never,
    documents as never,
    { config },
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('lists boîtes without the token', async () => {
    const connectedAt = new Date('2026-10-01T10:00:00.000Z');
    const lastReleveAt = new Date('2026-10-20T12:00:00.000Z');
    prisma.boite.findMany.mockResolvedValue([
      {
        id: 'b1',
        email: 'ada@gmail.com',
        connectedAt,
        lastReleveAt,
        folderId: 'f1',
        folder: { name: 'Travail' },
      },
    ]);
    prisma.document.count.mockResolvedValue(2);
    prisma.document.findMany.mockResolvedValue([
      {
        id: 'd1',
        title: 'avis.pdf',
        readingStatus: 'pret',
        favori: false,
        mimeType: 'application/pdf',
        sizeBytes: 12,
        originalFilename: 'avis.pdf',
        folderId: 'f1',
        openedAt: null,
        source: 'gmail',
        createdAt: lastReleveAt,
        updatedAt: lastReleveAt,
        rangement: null,
      },
    ]);
    await expect(service.list('u1')).resolves.toEqual({
      disponible: true,
      boites: [
        {
          id: 'b1',
          email: 'ada@gmail.com',
          connectedAt: connectedAt.toISOString(),
          lastReleveAt: lastReleveAt.toISOString(),
          folderId: 'f1',
          folderName: 'Travail',
          mailDocumentCount: 2,
          recentMail: [
            expect.objectContaining({ id: 'd1', title: 'avis.pdf' }),
          ],
        },
      ],
    });
  });

  it('stores a sealed refresh token after Google returns', async () => {
    gmail.exchange.mockResolvedValue({
      refreshToken: 'refresh-secret',
      accessToken: 'access',
    });
    gmail.profileEmail.mockResolvedValue('ada@gmail.com');
    prisma.boite.upsert.mockResolvedValue({
      id: 'b1',
      email: 'ada@gmail.com',
    });
    prisma.boiteMessage.updateMany.mockResolvedValue({ count: 0 });
    const state = service.authorize('u1').url;
    expect(state).toBe('https://accounts.google.com/start');
    const signed = (
      gmail.authorizeUrl.mock.calls as unknown as [string, string][]
    )[0][1];
    expect(readBoiteState(signed, key)).toBe('u1');

    await expect(
      service.complete('u1', { code: 'code', state: signed }),
    ).resolves.toEqual({ ok: true });

    const saved = (
      prisma.boite.upsert.mock.calls as unknown as [
        { create: { refreshTokenCipher: string; email: string } },
      ][]
    )[0][0];
    expect(saved.create.email).toBe('ada@gmail.com');
    expect(saved.create.refreshTokenCipher).not.toContain('refresh-secret');
    expect(openToken(saved.create.refreshTokenCipher, key)).toBe(
      'refresh-secret',
    );
  });

  it('refuses a state signed for someone else', async () => {
    service.authorize('u1');
    const state = (
      gmail.authorizeUrl.mock.calls as unknown as [string, string][]
    )[0][1];
    await expect(
      service.complete('u2', { code: 'code', state }),
    ).resolves.toEqual({ ok: false, raison: 'etat' });
    expect(gmail.exchange).not.toHaveBeenCalled();
  });

  it('does not store a token when Google fails', async () => {
    service.authorize('u1');
    const state = (
      gmail.authorizeUrl.mock.calls as unknown as [string, string][]
    )[0][1];
    gmail.exchange.mockRejectedValue(new GmailOAuthError('token'));

    await expect(
      service.complete('u1', { code: 'code', state }),
    ).resolves.toEqual({ ok: false, raison: 'echange' });
    expect(prisma.boite.upsert).not.toHaveBeenCalled();
  });

  it('stays unavailable without configuration', async () => {
    const disabled = new BoitesService(
      prisma as never,
      gmail as never,
      documents as never,
      { config: null },
    );
    await expect(disabled.list('u1')).resolves.toEqual({
      disponible: false,
      boites: [],
    });
    expect(() => disabled.authorize('u1')).toThrow(ServiceUnavailableException);
  });

  it('imports into the linked folder and remembers the message by email', async () => {
    prisma.boite.findFirst.mockResolvedValue({
      id: 'b1',
      ownerId: 'u1',
      email: 'ada@gmail.com',
      folderId: 'f1',
      refreshTokenCipher: sealToken('refresh-secret', key),
    });
    gmail.refreshAccessToken.mockResolvedValue('access');
    gmail.listMessageIds.mockResolvedValue(['m1', 'm2']);
    prisma.boiteMessage.findMany.mockResolvedValue([{ gmailMessageId: 'm2' }]);
    gmail.messageAttachments.mockResolvedValue([
      {
        attachmentId: 'a1',
        filename: 'avis.pdf',
        mimeType: 'application/pdf',
        size: 12,
      },
      {
        attachmentId: 'a2',
        filename: 'note.zip',
        mimeType: 'application/zip',
        size: 8,
      },
    ]);
    gmail.downloadAttachment.mockResolvedValue(Buffer.from('%PDF'));
    documents.upload.mockResolvedValue({ id: 'd1' });

    await expect(service.relever('u1', 'b1')).resolves.toEqual({
      imported: 1,
      messages: 1,
      skippedDuplicates: 0,
      skippedDuplicateDocumentId: null,
    });

    expect(prisma.boiteMessage.findMany).toHaveBeenCalledWith({
      where: {
        ownerId: 'u1',
        email: 'ada@gmail.com',
        gmailMessageId: { in: ['m1', 'm2'] },
      },
      select: { gmailMessageId: true },
    });
    expect(documents.upload).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({
        originalname: 'avis.pdf',
        mimetype: 'application/pdf',
      }),
      undefined,
      'f1',
      'gmail',
      'b1',
    );
    expect(prisma.boiteMessage.create).toHaveBeenCalledWith({
      data: {
        ownerId: 'u1',
        email: 'ada@gmail.com',
        boiteId: 'b1',
        gmailMessageId: 'm1',
      },
    });
    expect(prisma.boite.update).toHaveBeenCalledWith({
      where: { id: 'b1' },
      data: { lastReleveAt: expect.any(Date) as Date },
    });
  });

  it('disconnects without wiping seen messages', async () => {
    prisma.boite.findFirst.mockResolvedValue({ id: 'b1', ownerId: 'u1' });
    prisma.boite.delete.mockResolvedValue({ id: 'b1' });

    await service.disconnect('u1', 'b1');

    expect(prisma.boite.delete).toHaveBeenCalledWith({ where: { id: 'b1' } });
    expect(prisma.boiteMessage.deleteMany).not.toHaveBeenCalled();
  });

  it('reattaches orphan seen messages when reconnecting the same email', async () => {
    gmail.exchange.mockResolvedValue({
      accessToken: 'access',
      refreshToken: 'refresh-secret',
    });
    gmail.profileEmail.mockResolvedValue('ada@gmail.com');
    prisma.boite.upsert.mockResolvedValue({
      id: 'b2',
      email: 'ada@gmail.com',
    });
    prisma.boiteMessage.updateMany.mockResolvedValue({ count: 3 });

    const state = signBoiteState('u1', key);

    await expect(service.complete('u1', { code: 'c', state })).resolves.toEqual(
      { ok: true },
    );

    expect(prisma.boiteMessage.updateMany).toHaveBeenCalledWith({
      where: { ownerId: 'u1', email: 'ada@gmail.com', boiteId: null },
      data: { boiteId: 'b2' },
    });
  });

  it('skips attachments whose content hash already exists', async () => {
    prisma.boite.findFirst.mockResolvedValue({
      id: 'b1',
      ownerId: 'u1',
      email: 'ada@gmail.com',
      folderId: null,
      refreshTokenCipher: sealToken('refresh-secret', key),
    });
    gmail.refreshAccessToken.mockResolvedValue('access');
    gmail.listMessageIds.mockResolvedValue(['m1']);
    prisma.boiteMessage.findMany.mockResolvedValue([]);
    gmail.messageAttachments.mockResolvedValue([
      {
        attachmentId: 'a1',
        filename: 'avis.pdf',
        mimeType: 'application/pdf',
        size: 12,
      },
    ]);
    gmail.downloadAttachment.mockResolvedValue(Buffer.from('%PDF-dup'));
    documents.findActiveByContentHash.mockResolvedValue({ id: 'd-old' });

    await expect(service.relever('u1', 'b1')).resolves.toEqual({
      imported: 0,
      messages: 1,
      skippedDuplicates: 1,
      skippedDuplicateDocumentId: 'd-old',
    });
    expect(documents.upload).not.toHaveBeenCalled();
    expect(prisma.boiteMessage.create).toHaveBeenCalled();
  });

  it('refuses a relevé for an unknown boîte', async () => {
    prisma.boite.findFirst.mockResolvedValue(null);
    await expect(service.relever('u1', 'missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('creates a Gmail draft with owned documents as attachments', async () => {
    prisma.boite.findFirst.mockResolvedValue({
      id: 'b1',
      ownerId: 'u1',
      email: 'ada@gmail.com',
      refreshTokenCipher: sealToken('refresh-secret', key),
    });
    gmail.refreshAccessToken.mockResolvedValue('access');
    documents.readFile.mockResolvedValue({
      buffer: Buffer.from('%PDF'),
      mimeType: 'application/pdf',
      originalFilename: 'avis.pdf',
    });
    gmail.createDraft.mockResolvedValue({
      draftId: 'dr1',
      messageId: 'msg1',
    });

    const result = await service.creerBrouillon('u1', 'b1', {
      documentIds: ['d1'],
      to: 'bob@example.com',
      subject: 'Avis',
      body: 'Ci-joint',
    });

    expect(documents.readFile).toHaveBeenCalledWith('u1', 'd1');
    expect(gmail.createDraft).toHaveBeenCalledWith(
      'access',
      expect.any(String),
    );
    expect(result).toMatchObject({
      draftId: 'dr1',
      messageId: 'msg1',
    });
    expect(result.openUrl).toContain('authuser=ada%40gmail.com');
    expect(result.openUrl).toContain('compose=msg1');
  });

  it('refuses a draft without a valid recipient', async () => {
    await expect(
      service.creerBrouillon('u1', 'b1', {
        documentIds: ['d1'],
        to: 'not-an-email',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(documents.readFile).not.toHaveBeenCalled();
  });

  it('asks to reconnect when Gmail rejects draft scope', async () => {
    prisma.boite.findFirst.mockResolvedValue({
      id: 'b1',
      ownerId: 'u1',
      email: 'ada@gmail.com',
      refreshTokenCipher: sealToken('refresh-secret', key),
    });
    gmail.refreshAccessToken.mockResolvedValue('access');
    documents.readFile.mockResolvedValue({
      buffer: Buffer.from('x'),
      mimeType: 'application/pdf',
      originalFilename: 'a.pdf',
    });
    gmail.createDraft.mockRejectedValue(new GmailOAuthError('draft', 403));

    await expect(
      service.creerBrouillon('u1', 'b1', {
        documentIds: ['d1'],
        to: 'bob@example.com',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('links a folder owned by the user', async () => {
    prisma.boite.findFirst.mockResolvedValue({
      id: 'b1',
      ownerId: 'u1',
    });
    prisma.folder.findFirst.mockResolvedValue({ id: 'f1' });
    const connectedAt = new Date('2026-10-01T10:00:00.000Z');
    prisma.boite.update.mockResolvedValue({
      id: 'b1',
      email: 'ada@gmail.com',
      connectedAt,
      lastReleveAt: null,
      folderId: 'f1',
      folder: { name: 'Travail' },
    });
    prisma.document.count.mockResolvedValue(0);
    prisma.document.findMany.mockResolvedValue([]);

    await expect(
      service.updateFolder('u1', 'b1', { folderId: 'f1' }),
    ).resolves.toMatchObject({
      id: 'b1',
      folderId: 'f1',
      folderName: 'Travail',
    });
  });
});
