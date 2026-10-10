import { BadRequestException, NotFoundException } from '@nestjs/common';
import { FoldersService } from './folders.service';

const at = new Date('2026-10-09T10:00:00.000Z');
const atIso = '2026-10-09T10:00:00.000Z';

describe('FoldersService', () => {
  const tx = {
    folder: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    document: {
      updateMany: jest.fn(),
    },
    documentFolder: {
      findMany: jest.fn(),
    },
  };

  const prisma = {
    folder: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn(async (fn: (client: typeof tx) => Promise<unknown>) =>
      fn(tx),
    ),
  };

  const service = new FoldersService(prisma as never);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('creates a root Folder for the owner', async () => {
      prisma.folder.create.mockResolvedValue({
        id: 'f1',
        name: 'Bail',
        parentId: null,
        ownerId: 'u1',
        updatedAt: at,
      });

      const result = await service.create('u1', { name: ' Bail ' });

      expect(prisma.folder.create).toHaveBeenCalledWith({
        data: { ownerId: 'u1', name: 'Bail', parentId: null },
      });
      expect(result).toEqual({
        id: 'f1',
        name: 'Bail',
        parentId: null,
        updatedAt: atIso,
      });
    });

    it('rejects a parent that is not owned by the user', async () => {
      prisma.folder.findFirst.mockResolvedValue(null);

      await expect(
        service.create('u1', { name: 'Sous', parentId: 'other' }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.folder.create).not.toHaveBeenCalled();
    });
  });

  describe('list', () => {
    it('returns only the owner Folders as summaries', async () => {
      prisma.folder.findMany.mockResolvedValue([
        { id: 'f1', name: 'A', parentId: null, updatedAt: at },
        { id: 'f2', name: 'B', parentId: 'f1', updatedAt: at },
      ]);

      await expect(service.list('u1')).resolves.toEqual([
        { id: 'f1', name: 'A', parentId: null, updatedAt: atIso },
        { id: 'f2', name: 'B', parentId: 'f1', updatedAt: atIso },
      ]);
      expect(prisma.folder.findMany).toHaveBeenCalledWith({
        where: { ownerId: 'u1' },
        select: { id: true, name: true, parentId: true, updatedAt: true },
        orderBy: { name: 'asc' },
      });
    });
  });

  describe('get', () => {
    const docFields = {
      readingStatus: 'pret' as const,
      favori: false,
      mimeType: 'application/pdf',
      sizeBytes: 2048,
      originalFilename: 'contrat.pdf',
      createdAt: at,
      updatedAt: at,
    };

    it('returns direct children and direct Documents only', async () => {
      prisma.folder.findFirst.mockResolvedValue({
        id: 'f1',
        name: 'Root',
        parentId: null,
        updatedAt: at,
        children: [{ id: 'f2', name: 'Child', parentId: 'f1', updatedAt: at }],
        documents: [
          {
            document: {
              id: 'd1',
              title: 'Contrat',
              ...docFields,
              deletedAt: null,
            },
          },
        ],
      });

      await expect(service.get('u1', 'f1')).resolves.toEqual({
        id: 'f1',
        name: 'Root',
        parentId: null,
        updatedAt: atIso,
        children: [
          { id: 'f2', name: 'Child', parentId: 'f1', updatedAt: atIso },
        ],
        documents: [
          {
            id: 'd1',
            title: 'Contrat',
            readingStatus: 'pret',
            favori: false,
            mimeType: 'application/pdf',
            sizeBytes: 2048,
            originalFilename: 'contrat.pdf',
            createdAt: atIso,
            updatedAt: atIso,
          },
        ],
      });
    });

    it('hides soft-deleted Documents from the Folder listing', async () => {
      prisma.folder.findFirst.mockResolvedValue({
        id: 'f1',
        name: 'Root',
        parentId: null,
        updatedAt: at,
        children: [],
        documents: [
          {
            document: {
              id: 'd-gone',
              title: 'Corbeille',
              ...docFields,
              originalFilename: 'gone.pdf',
              deletedAt: new Date('2026-01-01'),
            },
          },
          {
            document: {
              id: 'd-ok',
              title: 'Actif',
              ...docFields,
              originalFilename: 'actif.pdf',
              deletedAt: null,
            },
          },
        ],
      });

      const detail = await service.get('u1', 'f1');
      expect(detail.documents).toEqual([
        {
          id: 'd-ok',
          title: 'Actif',
          readingStatus: 'pret',
          favori: false,
          mimeType: 'application/pdf',
          sizeBytes: 2048,
          originalFilename: 'actif.pdf',
          createdAt: atIso,
          updatedAt: atIso,
        },
      ]);
    });

    it('returns 404 when the Folder is missing or not owned', async () => {
      prisma.folder.findFirst.mockResolvedValue(null);
      await expect(service.get('u1', 'missing')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('renames a Folder', async () => {
      prisma.folder.findFirst.mockResolvedValue({
        id: 'f1',
        name: 'Old',
        parentId: null,
        ownerId: 'u1',
      });
      prisma.folder.update.mockResolvedValue({
        id: 'f1',
        name: 'New',
        parentId: null,
        updatedAt: at,
      });

      await expect(
        service.update('u1', 'f1', { name: ' New ' }),
      ).resolves.toEqual({
        id: 'f1',
        name: 'New',
        parentId: null,
        updatedAt: atIso,
      });
    });

    it('rejects moving a Folder under its own descendant', async () => {
      prisma.folder.findFirst
        .mockResolvedValueOnce({
          id: 'f1',
          name: 'Root',
          parentId: null,
          ownerId: 'u1',
        })
        .mockResolvedValueOnce({
          id: 'f2',
          name: 'Child',
          parentId: 'f1',
          ownerId: 'u1',
        });
      prisma.folder.findMany
        .mockResolvedValueOnce([{ id: 'f2' }])
        .mockResolvedValueOnce([]);

      await expect(
        service.update('u1', 'f1', { parentId: 'f2' }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.folder.update).not.toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('soft-deletes Documents that belonged only to the deleted subtree', async () => {
      tx.folder.findFirst.mockResolvedValue({
        id: 'f1',
        ownerId: 'u1',
        parentId: null,
      });
      // subtree: f1 → f2
      tx.folder.findMany
        .mockResolvedValueOnce([{ id: 'f2' }])
        .mockResolvedValueOnce([]);
      tx.documentFolder.findMany
        .mockResolvedValueOnce([
          { documentId: 'd-exclusive' },
          { documentId: 'd-shared' },
        ])
        .mockResolvedValueOnce([
          { documentId: 'd-exclusive', folderId: 'f1' },
          { documentId: 'd-shared', folderId: 'f2' },
          { documentId: 'd-shared', folderId: 'f-outside' },
        ]);
      tx.document.updateMany.mockResolvedValue({ count: 1 });
      tx.folder.delete.mockResolvedValue({});

      await service.delete('u1', 'f1');

      expect(tx.document.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: { in: ['d-exclusive'] },
            ownerId: 'u1',
            deletedAt: null,
          },
        }),
      );
      const softDeleteArgs = tx.document.updateMany.mock
        .calls[0] as unknown as [{ data: { deletedAt: Date } }];
      expect(softDeleteArgs[0].data.deletedAt).toBeInstanceOf(Date);
      expect(tx.folder.delete).toHaveBeenNthCalledWith(1, {
        where: { id: 'f2' },
      });
      expect(tx.folder.delete).toHaveBeenNthCalledWith(2, {
        where: { id: 'f1' },
      });
    });

    it('returns 404 when deleting a Folder not owned by the user', async () => {
      tx.folder.findFirst.mockResolvedValue(null);

      await expect(service.delete('u1', 'f-other')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(tx.document.updateMany).not.toHaveBeenCalled();
    });
  });
});
