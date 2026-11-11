import { NotFoundException } from '@nestjs/common';
import { RangementsService } from './rangements.service';

const notice = {
  type: 'Avis',
  summary: 'Avis d’impôt sur les revenus 2025.',
  facts: [{ id: 'n1', label: 'Émetteur', value: 'DGFiP', page: 1 }],
};

const folders = [
  { id: 'f1', name: 'Impôts', parentId: null },
  { id: 'f2', name: '2025', parentId: 'f1' },
];

describe('RangementsService', () => {
  const tx = {
    $queryRaw: jest.fn(),
    rangement: { findFirst: jest.fn(), delete: jest.fn() },
    folder: { findMany: jest.fn(), create: jest.fn() },
    document: { update: jest.fn() },
  };
  const prisma = {
    document: { findFirst: jest.fn(), findMany: jest.fn() },
    folder: { findMany: jest.fn() },
    rangement: {
      upsert: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      updateMany: jest.fn(),
    },
    $transaction: jest.fn((run: (client: typeof tx) => Promise<unknown>) =>
      run(tx),
    ),
  };
  const notices = { findForDocument: jest.fn() };
  const dismissals = { listBlocked: jest.fn(), dismiss: jest.fn() };
  const model = { propose: jest.fn() };
  const service = new RangementsService(
    prisma as never,
    notices as never,
    dismissals as never,
    model,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.document.findFirst.mockResolvedValue({
      id: 'd1',
      ownerId: 'u1',
      title: 'Avis 2026',
      rangement: null,
    });
    prisma.folder.findMany.mockResolvedValue(folders);
    tx.folder.findMany.mockResolvedValue(folders);
    notices.findForDocument.mockResolvedValue(notice);
    dismissals.listBlocked.mockResolvedValue(new Set());
    prisma.document.findMany.mockResolvedValue([]);
  });

  describe('propose', () => {
    it('stores a deterministic match without calling the model', async () => {
      await service.propose('d1');

      expect(model.propose).not.toHaveBeenCalled();
      expect(prisma.rangement.upsert).toHaveBeenCalledWith({
        where: { documentId: 'd1' },
        create: expect.objectContaining({
          documentId: 'd1',
          ownerId: 'u1',
          path: ['Impôts', '2025'],
          reason: expect.stringContaining('Dossier existant') as string,
        }) as unknown,
        update: expect.objectContaining({
          path: ['Impôts', '2025'],
          reason: expect.stringContaining('Dossier existant') as string,
        }) as unknown,
      });
    });

    it('falls back to the model, snaps the path, then stores', async () => {
      notices.findForDocument.mockResolvedValue({
        type: 'Courrier',
        summary: 'Lettre diverse 2026.',
        facts: [],
      });
      prisma.document.findFirst.mockResolvedValue({
        id: 'd1',
        ownerId: 'u1',
        title: 'Courrier divers 2026',
        rangement: null,
      });
      model.propose.mockResolvedValue('dossier | Impôts / 2026');
      prisma.document.findMany.mockResolvedValue([
        {
          folderId: 'f2',
          notice: { type: 'Avis' },
        },
      ]);

      await service.propose('d1');

      expect(model.propose).toHaveBeenCalledWith({
        title: 'Courrier divers 2026',
        notice: {
          type: 'Courrier',
          summary: 'Lettre diverse 2026.',
          facts: [],
        },
        folderPaths: ['Impôts', 'Impôts / 2025'],
        recentAccepted: [{ type: 'Avis', path: ['Impôts', '2025'] }],
      });
      expect(prisma.rangement.upsert).toHaveBeenCalledWith({
        where: { documentId: 'd1' },
        create: expect.objectContaining({
          path: ['Impôts', '2026'],
          reason: expect.stringContaining('Impôts') as string,
        }) as unknown,
        update: expect.objectContaining({
          path: ['Impôts', '2026'],
        }) as unknown,
      });
    });

    it('proposes nothing outside the root, without a Notice, or once dismissed', async () => {
      prisma.document.findFirst.mockResolvedValueOnce(null);
      await service.propose('d1');

      notices.findForDocument.mockResolvedValueOnce(null);
      await service.propose('d1');

      prisma.document.findFirst.mockResolvedValueOnce({
        id: 'd1',
        ownerId: 'u1',
        title: 'Avis 2026',
        rangement: { dismissedAt: new Date() },
      });
      await service.propose('d1');

      expect(model.propose).not.toHaveBeenCalled();
      expect(prisma.rangement.upsert).not.toHaveBeenCalled();
    });

    it('stores nothing when the model fails or answers out of format', async () => {
      notices.findForDocument.mockResolvedValue({
        type: 'Courrier',
        summary: 'Lettre.',
        facts: [],
      });
      prisma.document.findFirst.mockResolvedValue({
        id: 'd1',
        ownerId: 'u1',
        title: 'Courrier',
        rangement: null,
      });

      model.propose.mockRejectedValueOnce(new Error('down'));
      await service.propose('d1');

      model.propose.mockResolvedValueOnce('aucun');
      await service.propose('d1');

      expect(prisma.rangement.upsert).not.toHaveBeenCalled();
    });

    it('asks the model for two Documents at a time when no deterministic hit', async () => {
      notices.findForDocument.mockResolvedValue({
        type: 'Courrier',
        summary: 'Lettre.',
        facts: [],
      });
      const queued = new RangementsService(
        prisma as never,
        notices as never,
        dismissals as never,
        model,
      );
      let release: () => void = () => undefined;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      model.propose.mockImplementation(() => gate.then(() => 'aucun'));

      const runs = ['a', 'b', 'c'].map((id) => queued.propose(id));
      await new Promise((resolve) => setTimeout(resolve, 10));
      expect(model.propose).toHaveBeenCalledTimes(2);

      release();
      await Promise.all(runs);
      expect(model.propose).toHaveBeenCalledTimes(3);
    });

    it('can still propose deterministically when no model is configured', async () => {
      const disabled = new RangementsService(
        prisma as never,
        notices as never,
        dismissals as never,
        null,
      );
      await disabled.propose('d1');
      expect(prisma.rangement.upsert).toHaveBeenCalled();
      expect(model.propose).not.toHaveBeenCalled();
    });
  });

  describe('findForDocument', () => {
    it('shows existing names, creation flags, and reason', async () => {
      prisma.rangement.findFirst.mockResolvedValue({
        path: ['impots', '2026'],
        reason: 'Sous « Impôts » (2026)',
      });

      await expect(service.findForDocument('u1', 'd1')).resolves.toEqual({
        path: ['Impôts', '2026'],
        nouveau: true,
        aCreer: 1,
        reason: 'Sous « Impôts » (2026)',
      });
      expect(prisma.rangement.findFirst).toHaveBeenCalledWith({
        where: {
          documentId: 'd1',
          ownerId: 'u1',
          dismissedAt: null,
          document: { deletedAt: null, folderId: null },
        },
        select: { path: true, reason: true },
      });
    });

    it('lists every open proposal with one read of the Folders', async () => {
      prisma.rangement.findMany.mockResolvedValue([
        { documentId: 'd1', path: ['impots', '2026'], reason: null },
        { documentId: 'd2', path: ['Logement'], reason: 'Nouveau dossier' },
      ]);

      await expect(service.listOpen('u1')).resolves.toEqual([
        {
          documentId: 'd1',
          rangement: {
            path: ['Impôts', '2026'],
            nouveau: true,
            aCreer: 1,
            reason: null,
          },
        },
        {
          documentId: 'd2',
          rangement: {
            path: ['Logement'],
            nouveau: true,
            aCreer: 1,
            reason: 'Nouveau dossier',
          },
        },
      ]);
      expect(prisma.folder.findMany).toHaveBeenCalledTimes(1);
    });

    it('returns null without an open proposal', async () => {
      prisma.rangement.findFirst.mockResolvedValue(null);
      await expect(service.findForDocument('u1', 'd1')).resolves.toBeNull();
    });
  });

  describe('catchUp', () => {
    it('proposes only ready root Documents that have a Notice and no row', async () => {
      prisma.document.findMany.mockResolvedValue([{ id: 'd1' }, { id: 'd2' }]);
      // Deterministic hit for Avis → Impôts/2025 : no LLM
      await expect(service.catchUp('u1')).resolves.toBe(2);
      expect(prisma.document.findMany).toHaveBeenCalledWith({
        where: {
          ownerId: 'u1',
          deletedAt: null,
          folderId: null,
          readingStatus: 'pret',
          notice: { isNot: null },
          rangement: { is: null },
        },
        select: { id: true },
        orderBy: { updatedAt: 'desc' },
      });
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(prisma.rangement.upsert).toHaveBeenCalledTimes(2);
    });
  });

  describe('accept', () => {
    it('reuses existing Folders and moves the Document', async () => {
      tx.rangement.findFirst.mockResolvedValue({ path: ['Impôts', '2025'] });

      await service.accept('u1', 'd1');

      expect(tx.$queryRaw).toHaveBeenCalled();
      expect(tx.folder.create).not.toHaveBeenCalled();
      expect(tx.document.update).toHaveBeenCalledWith({
        where: { id: 'd1' },
        data: { folderId: 'f2' },
      });
      expect(tx.rangement.delete).toHaveBeenCalledWith({
        where: { documentId: 'd1' },
      });
    });

    it('creates the missing Folders under the last existing one', async () => {
      tx.rangement.findFirst.mockResolvedValue({
        path: ['Impôts', '2026', 'Avis'],
      });
      tx.folder.create
        .mockResolvedValueOnce({ id: 'n1' })
        .mockResolvedValueOnce({ id: 'n2' });

      await service.accept('u1', 'd1');

      expect(tx.folder.create).toHaveBeenNthCalledWith(1, {
        data: { ownerId: 'u1', name: '2026', parentId: 'f1' },
        select: { id: true },
      });
      expect(tx.folder.create).toHaveBeenNthCalledWith(2, {
        data: { ownerId: 'u1', name: 'Avis', parentId: 'n1' },
        select: { id: true },
      });
      expect(tx.document.update).toHaveBeenCalledWith({
        where: { id: 'd1' },
        data: { folderId: 'n2' },
      });
    });

    it('refuses without an open proposal of this User', async () => {
      tx.rangement.findFirst.mockResolvedValue(null);

      await expect(service.accept('u2', 'd1')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(tx.rangement.findFirst).toHaveBeenCalledWith({
        where: {
          documentId: 'd1',
          ownerId: 'u2',
          dismissedAt: null,
          document: { deletedAt: null, folderId: null },
        },
        select: { path: true },
      });
      expect(tx.document.update).not.toHaveBeenCalled();
    });
  });

  describe('dismiss', () => {
    it('dismisses an open proposal and soft-blocks the path', async () => {
      prisma.rangement.findFirst.mockResolvedValue({
        path: ['Impôts', '2025'],
        document: { notice: { type: 'Avis' } },
      });
      prisma.rangement.updateMany.mockResolvedValue({ count: 1 });

      await service.dismiss('u1', 'd1');

      expect(prisma.rangement.updateMany).toHaveBeenCalledWith({
        where: {
          documentId: 'd1',
          ownerId: 'u1',
          dismissedAt: null,
        },
        data: { dismissedAt: expect.any(Date) as Date },
      });
      expect(dismissals.dismiss).toHaveBeenCalledWith('u1', 'Avis', [
        'Impôts',
        '2025',
      ]);
    });

    it('returns 404 when there is nothing to dismiss', async () => {
      prisma.rangement.findFirst.mockResolvedValue(null);
      await expect(service.dismiss('u1', 'd1')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(dismissals.dismiss).not.toHaveBeenCalled();
    });
  });
});
