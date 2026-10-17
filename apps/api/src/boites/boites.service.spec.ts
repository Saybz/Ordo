import { NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { BoitesService } from './boites.service';
import { openToken, readBoiteState, sealToken } from './boite-seal';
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
      findUnique: jest.fn(),
      upsert: jest.fn(),
      deleteMany: jest.fn(),
    },
    boiteMessage: {
      findMany: jest.fn(),
      create: jest.fn(),
      deleteMany: jest.fn(),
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
  };
  const documents = {
    upload: jest.fn(),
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

  it('hides the token and reports the address', async () => {
    prisma.boite.findUnique.mockResolvedValue({ email: 'ada@gmail.com' });
    await expect(service.status('u1')).resolves.toEqual({
      disponible: true,
      email: 'ada@gmail.com',
    });
    expect(prisma.boite.findUnique).toHaveBeenCalledWith({
      where: { ownerId: 'u1' },
      select: { email: true },
    });
  });

  it('stores a sealed refresh token after Google returns', async () => {
    gmail.exchange.mockResolvedValue({
      refreshToken: 'refresh-secret',
      accessToken: 'access',
    });
    gmail.profileEmail.mockResolvedValue('ada@gmail.com');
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
    await expect(disabled.status('u1')).resolves.toEqual({
      disponible: false,
      email: null,
    });
    expect(() => disabled.authorize('u1')).toThrow(ServiceUnavailableException);
  });

  it('imports allowed attachments once and remembers the message', async () => {
    prisma.boite.findUnique.mockResolvedValue({
      ownerId: 'u1',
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

    await expect(service.relever('u1')).resolves.toEqual({
      imported: 1,
      messages: 1,
    });

    expect(gmail.messageAttachments).toHaveBeenCalledTimes(1);
    expect(gmail.messageAttachments).toHaveBeenCalledWith('access', 'm1');
    expect(documents.upload).toHaveBeenCalledTimes(1);
    const uploadCall = (
      documents.upload.mock.calls as unknown as [
        string,
        { originalname: string; mimetype: string },
        unknown,
        unknown,
        string,
      ][]
    )[0];
    expect(uploadCall[1]).toMatchObject({
      originalname: 'avis.pdf',
      mimetype: 'application/pdf',
    });
    expect(uploadCall[4]).toBe('gmail');
    expect(prisma.boiteMessage.create).toHaveBeenCalledWith({
      data: { ownerId: 'u1', gmailMessageId: 'm1' },
    });
  });

  it('refuses a relevé without a connected boîte', async () => {
    prisma.boite.findUnique.mockResolvedValue(null);
    await expect(service.relever('u1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
