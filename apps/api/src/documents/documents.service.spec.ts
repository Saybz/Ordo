import { BadRequestException, NotFoundException } from '@nestjs/common';
import { DocumentsService } from './documents.service';

describe('DocumentsService', () => {
  const prisma = {
    document: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
  };
  const storage = {
    putObject: jest.fn(),
    deleteObject: jest.fn(),
    presignGetObject: jest.fn(),
  };

  const service = new DocumentsService(prisma as never, storage as never);

  const file = {
    originalname: 'bail.pdf',
    mimetype: 'application/pdf',
    size: 12,
    buffer: Buffer.from('%PDF-demo'),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('uploads to storage then creates a Document without exposing storageKey', async () => {
    prisma.document.create.mockResolvedValue({
      id: 'd1',
      title: 'Bail',
      readingStatus: 'en_analyse',
      favori: false,
      mimeType: 'application/pdf',
      sizeBytes: 12,
      originalFilename: 'bail.pdf',
      storageKey: 'users/u1/documents/d1',
      createdAt: new Date('2026-10-09T10:00:00.000Z'),
      updatedAt: new Date('2026-10-09T10:00:00.000Z'),
    });

    const result = await service.upload('u1', file, ' Bail ');

    expect(storage.putObject).toHaveBeenCalledWith(
      expect.stringMatching(/^users\/u1\/documents\//),
      file.buffer,
      'application/pdf',
    );
    expect(result).toEqual({
      id: 'd1',
      title: 'Bail',
      readingStatus: 'en_analyse',
      favori: false,
      mimeType: 'application/pdf',
      sizeBytes: 12,
      originalFilename: 'bail.pdf',
      createdAt: '2026-10-09T10:00:00.000Z',
      updatedAt: '2026-10-09T10:00:00.000Z',
    });
    expect(result).not.toHaveProperty('storageKey');
  });

  it('best-effort deletes the object when Postgres create fails', async () => {
    storage.putObject.mockResolvedValue(undefined);
    prisma.document.create.mockRejectedValue(new Error('db down'));

    await expect(service.upload('u1', file)).rejects.toThrow('db down');
    expect(storage.deleteObject).toHaveBeenCalled();
  });

  it('rejects missing or unsupported files', async () => {
    await expect(service.upload('u1', undefined)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(
      service.upload('u1', { ...file, mimetype: 'text/plain' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('lists only active Documents for the owner', async () => {
    prisma.document.findMany.mockResolvedValue([]);
    await service.list('u1');
    expect(prisma.document.findMany).toHaveBeenCalledWith({
      where: { ownerId: 'u1', deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  });

  it('lists À vérifier as Documents with at least one open Alerte', async () => {
    prisma.document.findMany.mockResolvedValue([]);
    await service.listAVerifier('u1');
    expect(prisma.document.findMany).toHaveBeenCalledWith({
      where: {
        ownerId: 'u1',
        deletedAt: null,
        alertes: { some: { dismissedAt: null } },
      },
      orderBy: { createdAt: 'desc' },
    });
  });

  it('download checks ownership then returns a short URL without logging secrets', async () => {
    prisma.document.findFirst.mockResolvedValue({
      id: 'd1',
      title: 'Bail',
      readingStatus: 'en_analyse',
      favori: false,
      mimeType: 'application/pdf',
      sizeBytes: 12,
      originalFilename: 'bail.pdf',
      storageKey: 'users/u1/documents/d1',
      createdAt: new Date('2026-10-09T10:00:00.000Z'),
      updatedAt: new Date('2026-10-09T10:00:00.000Z'),
    });
    storage.presignGetObject.mockReturnValue({
      url: 'http://127.0.0.1:9000/ordo/users/u1/documents/d1?X-Amz-Signature=abc',
      expiresAt: new Date('2026-10-09T10:01:00.000Z'),
    });

    const result = await service.download('u1', 'd1');
    expect(result).toEqual({
      url: 'http://127.0.0.1:9000/ordo/users/u1/documents/d1?X-Amz-Signature=abc',
      expiresAt: '2026-10-09T10:01:00.000Z',
    });
    expect(result).not.toHaveProperty('storageKey');
  });

  it('returns 404 when the Document is missing or not owned', async () => {
    prisma.document.findFirst.mockResolvedValue(null);
    await expect(service.get('u1', 'missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('updates favori after ownership check', async () => {
    prisma.document.findFirst.mockResolvedValue({
      id: 'd1',
      title: 'Bail',
      readingStatus: 'pret',
      favori: false,
      mimeType: 'application/pdf',
      sizeBytes: 12,
      originalFilename: 'bail.pdf',
      storageKey: 'users/u1/documents/d1',
      createdAt: new Date('2026-10-09T10:00:00.000Z'),
      updatedAt: new Date('2026-10-09T10:00:00.000Z'),
    });
    prisma.document.update.mockResolvedValue({
      id: 'd1',
      title: 'Bail',
      readingStatus: 'pret',
      favori: true,
      mimeType: 'application/pdf',
      sizeBytes: 12,
      originalFilename: 'bail.pdf',
      createdAt: new Date('2026-10-09T10:00:00.000Z'),
      updatedAt: new Date('2026-10-09T11:00:00.000Z'),
    });

    const result = await service.update('u1', 'd1', { favori: true });

    expect(prisma.document.findFirst).toHaveBeenCalledWith({
      where: { id: 'd1', ownerId: 'u1', deletedAt: null },
    });
    expect(prisma.document.update).toHaveBeenCalledWith({
      where: { id: 'd1' },
      data: { favori: true },
    });
    expect(result.favori).toBe(true);
    expect(result).not.toHaveProperty('storageKey');
  });

  it('returns 404 when toggling favori on a missing Document', async () => {
    prisma.document.findFirst.mockResolvedValue(null);
    await expect(
      service.update('u1', 'missing', { favori: true }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.document.update).not.toHaveBeenCalled();
  });
});
