import { NotFoundException } from '@nestjs/common';
import { CorbeilleService } from './corbeille.service';

describe('CorbeilleService', () => {
  const prisma = {
    document: {
      findMany: jest.fn(),
      updateMany: jest.fn(),
      findUniqueOrThrow: jest.fn(),
    },
  };
  const config = { purgeSecret: 'secret', retentionDays: 30 };
  const service = new CorbeilleService(prisma as never, config);

  const deletedDoc = {
    id: 'd1',
    title: 'Bail',
    readingStatus: 'pret' as const,
    favori: true,
    mimeType: 'application/pdf',
    sizeBytes: 12,
    originalFilename: 'bail.pdf',
    folderId: 'f1',
    storageKey: 'users/u1/documents/d1',
    deletedAt: new Date('2026-10-01T08:00:00.000Z'),
    createdAt: new Date('2026-09-01T10:00:00.000Z'),
    updatedAt: new Date('2026-10-01T08:00:00.000Z'),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('list', () => {
    it('lists only the owner deleted Documents, with origin folder and purge date', async () => {
      prisma.document.findMany.mockResolvedValue([
        { ...deletedDoc, folder: { name: 'Logement' } },
      ]);

      const [item] = await service.list('u1');

      expect(prisma.document.findMany).toHaveBeenCalledWith({
        where: { ownerId: 'u1', deletedAt: { not: null } },
        include: { folder: { select: { name: true } } },
        orderBy: { deletedAt: 'desc' },
      });
      expect(item).toMatchObject({
        id: 'd1',
        folderId: 'f1',
        folderName: 'Logement',
        deletedAt: '2026-10-01T08:00:00.000Z',
        purgeAt: '2026-10-31T08:00:00.000Z',
      });
      expect(item).not.toHaveProperty('storageKey');
    });

    it('reports a null folderName when the Document was at the root or its Folder is gone', async () => {
      prisma.document.findMany.mockResolvedValue([
        { ...deletedDoc, folderId: null, folder: null },
      ]);

      const [item] = await service.list('u1');

      expect(item).toMatchObject({ folderId: null, folderName: null });
    });
  });

  describe('restore', () => {
    it('clears deletedAt only for an owned Document in Corbeille', async () => {
      prisma.document.updateMany.mockResolvedValue({ count: 1 });
      prisma.document.findUniqueOrThrow.mockResolvedValue({
        ...deletedDoc,
        deletedAt: null,
      });

      const result = await service.restore('u1', 'd1');

      expect(prisma.document.updateMany).toHaveBeenCalledWith({
        where: { id: 'd1', ownerId: 'u1', deletedAt: { not: null } },
        data: { deletedAt: null },
      });
      expect(result).toMatchObject({ id: 'd1', folderId: 'f1', favori: true });
      expect(result).not.toHaveProperty('storageKey');
    });

    it('404s for another user, an active Document, or an already purged one', async () => {
      prisma.document.updateMany.mockResolvedValue({ count: 0 });

      await expect(service.restore('u2', 'd1')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(prisma.document.findUniqueOrThrow).not.toHaveBeenCalled();
    });
  });
});
