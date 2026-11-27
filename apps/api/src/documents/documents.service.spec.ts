import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { DocumentsService } from './documents.service';

describe('DocumentsService', () => {
  const prisma = {
    document: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    folder: {
      findFirst: jest.fn(),
    },
  };
  const storage = {
    putObject: jest.fn(),
    copyObject: jest.fn(),
    deleteObject: jest.fn(),
    presignGetObject: jest.fn(),
  };
  const reading = {
    schedule: jest.fn(),
    copyPages: jest.fn().mockResolvedValue(undefined),
  };
  const notices = {
    findForDocument: jest.fn().mockResolvedValue(null),
    copy: jest.fn().mockResolvedValue(undefined),
    ignoreFact: jest.fn(),
  };
  const readingNotices = {
    schedule: jest.fn(),
  };
  const rangements = {
    findForDocument: jest.fn().mockResolvedValue(null),
    accept: jest.fn().mockResolvedValue(undefined),
    dismiss: jest.fn().mockResolvedValue(undefined),
    dismissOnMove: jest.fn().mockResolvedValue(undefined),
    listOpen: jest.fn().mockResolvedValue([]),
    eligibleIds: jest.fn().mockResolvedValue([]),
    catchUp: jest.fn().mockResolvedValue(0),
  };
  const demarches = {
    listForDocument: jest.fn().mockResolvedValue([]),
    suggestForDocument: jest.fn().mockResolvedValue([]),
  };
  const doublons = {
    findForDocument: jest.fn().mockResolvedValue(null),
    ecarter: jest.fn().mockResolvedValue(undefined),
  };

  const service = new DocumentsService(
    prisma as never,
    storage as never,
    reading as never,
    notices as never,
    readingNotices as never,
    rangements as never,
    demarches as never,
    doublons as never,
  );

  function lastCreatedData(): Record<string, unknown> {
    const calls = prisma.document.create.mock.calls as unknown as [
      { data: Record<string, unknown> },
    ][];
    return calls[calls.length - 1][0].data;
  }

  const file = {
    originalname: 'bail.pdf',
    mimetype: 'application/pdf',
    size: 12,
    buffer: Buffer.from('%PDF-demo'),
  };

  const storedDoc = {
    id: 'd1',
    title: 'Bail',
    readingStatus: 'pret' as const,
    favori: true,
    mimeType: 'application/pdf',
    sizeBytes: 12,
    originalFilename: 'bail.pdf',
    folderId: null,
    openedAt: null,
    source: 'manuel' as const,
    storageKey: 'users/u1/documents/d1',
    createdAt: new Date('2026-10-09T10:00:00.000Z'),
    updatedAt: new Date('2026-10-09T10:00:00.000Z'),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.document.create.mockImplementation(
      ({ data }: { data: Record<string, unknown> }) =>
        Promise.resolve({
          ...storedDoc,
          readingStatus: 'en_analyse',
          favori: false,
          ...data,
        }),
    );
  });

  describe('upload', () => {
    it('stores the object then creates a root Document without exposing storageKey', async () => {
      const result = await service.upload('u1', file, ' Bail ');

      expect(storage.putObject).toHaveBeenCalledWith(
        expect.stringMatching(/^users\/u1\/documents\//),
        file.buffer,
        'application/pdf',
      );
      expect(lastCreatedData()).toMatchObject({
        title: 'Bail',
        folderId: null,
      });
      expect(result.folderId).toBeNull();
      expect(result).not.toHaveProperty('storageKey');
      expect(reading.schedule).toHaveBeenCalledWith(result.id);
    });

    it('places the Document only in the given Folder', async () => {
      prisma.folder.findFirst.mockResolvedValue({ id: 'f1' });
      const result = await service.upload('u1', file, undefined, 'f1');

      expect(prisma.folder.findFirst).toHaveBeenCalledWith({
        where: { id: 'f1', ownerId: 'u1' },
        select: { id: true },
      });
      expect(lastCreatedData()).toMatchObject({ folderId: 'f1' });
      expect(result.folderId).toBe('f1');
    });

    it('rejects upload into a Folder the user does not own', async () => {
      prisma.folder.findFirst.mockResolvedValue(null);
      await expect(
        service.upload('u1', file, undefined, 'missing'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(storage.putObject).not.toHaveBeenCalled();
    });

    it('best-effort deletes the object when Postgres create fails', async () => {
      prisma.document.create.mockRejectedValue(new Error('db down'));

      await expect(service.upload('u1', file)).rejects.toThrow('db down');
      expect(storage.deleteObject).toHaveBeenCalled();
      expect(reading.schedule).not.toHaveBeenCalled();
    });

    it('rejects missing or unsupported files', async () => {
      await expect(service.upload('u1', undefined)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      await expect(
        service.upload('u1', { ...file, mimetype: 'text/plain' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('list', () => {
    it('lists every active Document for the owner by default', async () => {
      prisma.document.findMany.mockResolvedValue([]);
      await service.list('u1');
      expect(prisma.document.findMany).toHaveBeenCalledWith({
        where: { ownerId: 'u1', deletedAt: null },
        include: { rangement: { select: { dismissedAt: true } } },
        orderBy: { createdAt: 'desc' },
      });
    });

    it('lists only Documents without Folder for location=root', async () => {
      prisma.document.findMany.mockResolvedValue([]);
      await service.list('u1', 'root');
      expect(prisma.document.findMany).toHaveBeenCalledWith({
        where: { ownerId: 'u1', deletedAt: null, folderId: null },
        include: { rangement: { select: { dismissedAt: true } } },
        orderBy: { createdAt: 'desc' },
      });
    });

    it('rejects an unknown location', async () => {
      await expect(service.list('u1', 'elsewhere')).rejects.toBeInstanceOf(
        BadRequestException,
      );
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
        include: { rangement: { select: { dismissedAt: true } } },
        orderBy: { createdAt: 'desc' },
      });
    });

    it('lists Non lus as Documents whose fiche was never opened', async () => {
      prisma.document.findMany.mockResolvedValue([]);
      await service.listNonLus('u1');
      expect(prisma.document.findMany).toHaveBeenCalledWith({
        where: { ownerId: 'u1', deletedAt: null, openedAt: null },
        include: { rangement: { select: { dismissedAt: true } } },
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('markOpened', () => {
    it('sets openedAt on an active Document that was never opened', async () => {
      const opened = new Date('2026-10-11T12:00:00.000Z');
      prisma.document.findFirst
        .mockResolvedValueOnce({ ...storedDoc, openedAt: null })
        .mockResolvedValueOnce({ ...storedDoc, openedAt: opened });
      prisma.document.updateMany.mockResolvedValue({ count: 1 });

      const result = await service.markOpened('u1', 'd1');

      const update = prisma.document.updateMany.mock.calls[0] as [
        { where: Record<string, unknown>; data: { openedAt: unknown } },
      ];
      expect(update[0].where).toEqual({
        id: 'd1',
        ownerId: 'u1',
        deletedAt: null,
        openedAt: null,
      });
      expect(update[0].data.openedAt).toBeInstanceOf(Date);
      expect(result.openedAt).toBe(opened.toISOString());
      expect(result).not.toHaveProperty('storageKey');
    });

    it('returns 404 when the Document is missing', async () => {
      prisma.document.findFirst.mockResolvedValue(null);
      await expect(service.markOpened('u1', 'missing')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(prisma.document.updateMany).not.toHaveBeenCalled();
    });
  });

  it('download checks ownership then returns a session-gated file path', async () => {
    prisma.document.findFirst.mockResolvedValue(storedDoc);

    const result = await service.download('u1', 'd1');
    expect(result.url).toBe('documents/d1/fichier');
    expect(result.expiresAt).toEqual(expect.any(String));
    expect(result).not.toHaveProperty('storageKey');
    expect(storage.presignGetObject).not.toHaveBeenCalled();
  });

  it('returns 404 when the Document is missing or not owned', async () => {
    prisma.document.findFirst.mockResolvedValue(null);
    await expect(service.get('u1', 'missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('returns the Notice with the fiche', async () => {
    prisma.document.findFirst.mockResolvedValue(storedDoc);
    notices.findForDocument.mockResolvedValueOnce({
      type: 'Facture',
      summary: null,
      facts: [{ label: 'Émetteur', value: 'EDF', page: 1 }],
    });

    const result = await service.get('u1', 'd1');

    expect(notices.findForDocument).toHaveBeenCalledWith('u1', 'd1');
    expect(result.notice).toEqual({
      type: 'Facture',
      summary: null,
      facts: [{ label: 'Émetteur', value: 'EDF', page: 1 }],
    });
    expect(result.demarches).toEqual([]);
    expect(result.demarcheSuggestions).toEqual([]);
    expect(result.possibleDoublon).toBeNull();
    expect(result).not.toHaveProperty('storageKey');
  });

  describe('rangement', () => {
    const proposed = { path: ['Impôts', '2026'], nouveau: true, aCreer: 1 };

    it('returns the open proposal with the fiche', async () => {
      prisma.document.findFirst.mockResolvedValue(storedDoc);
      rangements.findForDocument.mockResolvedValueOnce(proposed);

      const result = await service.get('u1', 'd1');

      expect(rangements.findForDocument).toHaveBeenCalledWith('u1', 'd1');
      expect(result.rangement).toEqual(proposed);
    });

    it('accepts after the ownership check', async () => {
      prisma.document.findFirst.mockResolvedValue(storedDoc);

      await service.ranger('u1', 'd1');

      expect(rangements.accept).toHaveBeenCalledWith('u1', 'd1');
    });

    it('dismisses after the ownership check', async () => {
      prisma.document.findFirst.mockResolvedValue(storedDoc);

      await service.ecarterRangement('u1', 'd1');

      expect(rangements.dismiss).toHaveBeenCalledWith('u1', 'd1');
    });

    it('does not touch the proposal of another User', async () => {
      prisma.document.findFirst.mockResolvedValue(null);

      await expect(service.ranger('u2', 'd1')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      await expect(service.ecarterRangement('u2', 'd1')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(rangements.accept).not.toHaveBeenCalled();
      expect(rangements.dismiss).not.toHaveBeenCalled();
    });

    it('lists active Documents at the root with an open proposal', async () => {
      prisma.document.findMany.mockResolvedValue([storedDoc]);
      rangements.listOpen.mockResolvedValue([
        {
          documentId: 'd1',
          rangement: { path: ['Impôts', '2026'], nouveau: true, aCreer: 1 },
        },
      ]);

      const result = await service.listARanger('u1');

      expect(prisma.document.findMany).toHaveBeenCalledWith({
        where: {
          ownerId: 'u1',
          deletedAt: null,
          folderId: null,
          rangement: { is: { dismissedAt: null } },
        },
        include: { rangement: { select: { dismissedAt: true } } },
        orderBy: { createdAt: 'desc' },
      });
      expect(result).toEqual([
        expect.objectContaining({
          id: 'd1',
          rangement: { path: ['Impôts', '2026'], nouveau: true, aCreer: 1 },
        }),
      ]);
    });
  });

  describe('rattraperRangements', () => {
    it('starts a proposal for each eligible Document and returns the count', async () => {
      rangements.catchUp.mockResolvedValue(2);

      await expect(service.rattraperRangements('u1')).resolves.toEqual({
        started: 2,
      });
      expect(rangements.catchUp).toHaveBeenCalledWith('u1');
    });

    it('lists eligible Documents for the button count', async () => {
      rangements.eligibleIds.mockResolvedValue(['d1']);
      prisma.document.findMany.mockResolvedValue([storedDoc]);

      const result = await service.listSansRangement('u1');

      expect(rangements.eligibleIds).toHaveBeenCalledWith('u1');
      expect(result.map((document) => document.id)).toEqual(['d1']);
    });
  });

  describe('decrire', () => {
    it('schedules a Notice only for a prêt Document without one', async () => {
      prisma.document.findFirst.mockResolvedValue(storedDoc);
      notices.findForDocument
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null);

      const result = await service.decrire('u1', 'd1');

      expect(readingNotices.schedule).toHaveBeenCalledWith('d1', true);
      expect(result.notice).toBeNull();
    });

    it('refuses when the Document already has a Notice', async () => {
      prisma.document.findFirst.mockResolvedValue(storedDoc);
      notices.findForDocument.mockResolvedValue({
        type: 'Facture',
        summary: null,
        facts: [],
      });

      await expect(service.decrire('u1', 'd1')).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(readingNotices.schedule).not.toHaveBeenCalled();
    });

    it('refuses when the Document is not prêt', async () => {
      prisma.document.findFirst.mockResolvedValue({
        ...storedDoc,
        readingStatus: 'illisible',
      });

      await expect(service.decrire('u1', 'd1')).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(readingNotices.schedule).not.toHaveBeenCalled();
    });
  });

  describe('redecrire', () => {
    const current = {
      type: 'Facture',
      summary: 'Reste 40 euros.',
      facts: [{ id: 'f1', label: 'Reste à payer', value: '40 euros', page: 1 }],
    };

    it('schedules a replacement when a Notice already exists', async () => {
      prisma.document.findFirst.mockResolvedValue(storedDoc);
      notices.findForDocument.mockResolvedValue(current);

      const result = await service.redecrire('u1', 'd1');

      expect(readingNotices.schedule).toHaveBeenCalledWith('d1', true);
      expect(result.notice).toEqual(current);
    });

    it('refuses when the Document has no Notice', async () => {
      prisma.document.findFirst.mockResolvedValue(storedDoc);
      notices.findForDocument.mockResolvedValue(null);

      await expect(service.redecrire('u1', 'd1')).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(readingNotices.schedule).not.toHaveBeenCalled();
    });
  });

  describe('ignorerFait', () => {
    it('drops the fact and returns the fiche with the rest of the Notice', async () => {
      prisma.document.findFirst.mockResolvedValue(storedDoc);
      const remaining = {
        type: 'Facture',
        summary: 'Reste 40 euros.',
        facts: [],
      };
      notices.ignoreFact.mockResolvedValue(remaining);
      notices.findForDocument.mockResolvedValue(remaining);

      const result = await service.ignorerFait('u1', 'd1', 'f1');

      expect(notices.ignoreFact).toHaveBeenCalledWith('u1', 'd1', 'f1');
      expect(result.notice).toEqual(remaining);
    });
  });

  describe('rattraperNotices', () => {
    it('schedules every prêt Document without a Notice', async () => {
      prisma.document.findMany.mockResolvedValue([
        { ...storedDoc, id: 'd1' },
        { ...storedDoc, id: 'd2' },
      ]);

      await expect(service.rattraperNotices('u1')).resolves.toEqual({
        started: 2,
      });
      expect(prisma.document.findMany).toHaveBeenCalledWith({
        where: {
          ownerId: 'u1',
          deletedAt: null,
          readingStatus: 'pret',
          notice: null,
        },
        orderBy: { updatedAt: 'desc' },
      });
      expect(readingNotices.schedule).toHaveBeenCalledWith('d1');
      expect(readingNotices.schedule).toHaveBeenCalledWith('d2');
    });
  });

  describe('update', () => {
    beforeEach(() => {
      prisma.document.findFirst.mockResolvedValue(storedDoc);
      prisma.document.update.mockImplementation(
        ({ data }: { data: Record<string, unknown> }) =>
          Promise.resolve({ ...storedDoc, ...data }),
      );
    });

    it('updates favori after ownership check', async () => {
      const result = await service.update('u1', 'd1', { favori: false });

      expect(prisma.document.findFirst).toHaveBeenCalledWith({
        where: { id: 'd1', ownerId: 'u1', deletedAt: null },
      });
      expect(prisma.document.update).toHaveBeenCalledWith({
        where: { id: 'd1' },
        data: { favori: false },
      });
      expect(result.favori).toBe(false);
    });

    it('renames the Document title', async () => {
      const result = await service.update('u1', 'd1', {
        title: '  Bail 2026  ',
      });

      expect(prisma.document.update).toHaveBeenCalledWith({
        where: { id: 'd1' },
        data: { title: 'Bail 2026' },
      });
      expect(result.title).toBe('Bail 2026');
    });

    it('moves the Document into a Folder the user owns', async () => {
      prisma.folder.findFirst.mockResolvedValue({ id: 'f1' });
      const result = await service.update('u1', 'd1', { folderId: 'f1' });

      expect(prisma.document.update).toHaveBeenCalledWith({
        where: { id: 'd1' },
        data: { folderId: 'f1' },
      });
      expect(result.folderId).toBe('f1');
      expect(rangements.dismissOnMove).toHaveBeenCalledWith('d1');
    });

    it('moves the Document back to the root with folderId null', async () => {
      prisma.document.findFirst.mockResolvedValue({
        ...storedDoc,
        folderId: 'f1',
      });
      await service.update('u1', 'd1', { folderId: null });

      expect(prisma.folder.findFirst).not.toHaveBeenCalled();
      expect(prisma.document.update).toHaveBeenCalledWith({
        where: { id: 'd1' },
        data: { folderId: null },
      });
    });

    it('keeps the proposal when the Emplacement does not change', async () => {
      await service.update('u1', 'd1', { folderId: null });
      await service.update('u1', 'd1', { favori: false });

      expect(rangements.dismissOnMove).not.toHaveBeenCalled();
    });

    it('refuses to move into a Folder the user does not own', async () => {
      prisma.folder.findFirst.mockResolvedValue(null);
      await expect(
        service.update('u1', 'd1', { folderId: 'other' }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.document.update).not.toHaveBeenCalled();
    });

    it('rejects an empty update', async () => {
      await expect(service.update('u1', 'd1', {})).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('returns 404 on a missing Document', async () => {
      prisma.document.findFirst.mockResolvedValue(null);
      await expect(
        service.update('u1', 'missing', { favori: true }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.document.update).not.toHaveBeenCalled();
    });
  });

  describe('copy', () => {
    beforeEach(() => {
      prisma.document.findFirst.mockResolvedValue(storedDoc);
      prisma.folder.findFirst.mockResolvedValue({ id: 'f2' });
    });

    it('duplicates the bytes and creates a distinct Document in the target Folder', async () => {
      const result = await service.copy('u1', 'd1', { folderId: 'f2' });

      const [sourceKey, targetKey] = storage.copyObject.mock.calls[0] as [
        string,
        string,
      ];
      expect(sourceKey).toBe('users/u1/documents/d1');
      expect(targetKey).toMatch(/^users\/u1\/documents\//);
      expect(targetKey).not.toBe(sourceKey);

      expect(lastCreatedData()).toMatchObject({
        ownerId: 'u1',
        title: 'Bail',
        readingStatus: 'pret',
        storageKey: targetKey,
        folderId: 'f2',
      });
      expect(lastCreatedData()).not.toHaveProperty('favori');
      expect(result.id).not.toBe('d1');
      expect(result.favori).toBe(false);
      expect(result).not.toHaveProperty('storageKey');
      expect(reading.copyPages).toHaveBeenCalledWith('d1', result.id);
      expect(notices.copy).toHaveBeenCalledWith('u1', 'd1', result.id);
      expect(reading.schedule).not.toHaveBeenCalled();
      // ADR 005 : une Copie ne reprend pas les Démarches.
      expect(lastCreatedData()).not.toHaveProperty('demarches');
    });

    it('schedules reading when the source is still en_analyse', async () => {
      prisma.document.findFirst.mockResolvedValue({
        ...storedDoc,
        readingStatus: 'en_analyse',
      });
      const result = await service.copy('u1', 'd1', { folderId: null });
      expect(reading.copyPages).toHaveBeenCalledWith('d1', result.id);
      expect(reading.schedule).toHaveBeenCalledWith(result.id);
    });

    it('copies to the root with folderId null', async () => {
      await service.copy('u1', 'd1', { folderId: null });
      expect(prisma.folder.findFirst).not.toHaveBeenCalled();
      expect(lastCreatedData()).toMatchObject({ folderId: null });
    });

    it('refuses to copy a Document the user does not own', async () => {
      prisma.document.findFirst.mockResolvedValue(null);
      await expect(
        service.copy('u1', 'other', { folderId: null }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(storage.copyObject).not.toHaveBeenCalled();
    });

    it('refuses to copy into a Folder the user does not own', async () => {
      prisma.folder.findFirst.mockResolvedValue(null);
      await expect(
        service.copy('u1', 'd1', { folderId: 'other' }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(storage.copyObject).not.toHaveBeenCalled();
    });

    it('removes the copied object when Postgres create fails', async () => {
      prisma.document.create.mockRejectedValue(new Error('db down'));
      await expect(
        service.copy('u1', 'd1', { folderId: 'f2' }),
      ).rejects.toThrow('db down');
      const [, targetKey] = storage.copyObject.mock.calls[0] as [
        string,
        string,
      ];
      expect(storage.deleteObject).toHaveBeenCalledWith(targetKey);
    });
  });

  describe('reread', () => {
    it('claims an illisible Document then schedules reading', async () => {
      prisma.document.findFirst
        .mockResolvedValueOnce({
          ...storedDoc,
          readingStatus: 'illisible',
        })
        .mockResolvedValueOnce({
          ...storedDoc,
          readingStatus: 'en_analyse',
        });
      prisma.document.updateMany.mockResolvedValue({ count: 1 });

      const result = await service.reread('u1', 'd1');

      expect(prisma.document.updateMany).toHaveBeenCalledWith({
        where: {
          id: 'd1',
          ownerId: 'u1',
          deletedAt: null,
          readingStatus: 'illisible',
        },
        data: { readingStatus: 'en_analyse' },
      });
      expect(reading.schedule).toHaveBeenCalledWith('d1');
      expect(result.readingStatus).toBe('en_analyse');
    });

    it('returns 409 without scheduling when the Document is not illisible', async () => {
      prisma.document.findFirst.mockResolvedValue(storedDoc);
      prisma.document.updateMany.mockResolvedValue({ count: 0 });

      await expect(service.reread('u1', 'd1')).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(reading.schedule).not.toHaveBeenCalled();
    });

    it('returns 404 for a missing Document', async () => {
      prisma.document.findFirst.mockResolvedValue(null);

      await expect(service.reread('u1', 'missing')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(prisma.document.updateMany).not.toHaveBeenCalled();
      expect(reading.schedule).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('soft-deletes an owned active Document and keeps its bytes', async () => {
      prisma.document.findFirst.mockResolvedValue(storedDoc);
      prisma.document.update.mockResolvedValue(storedDoc);

      await service.remove('u1', 'd1');

      expect(prisma.document.findFirst).toHaveBeenCalledWith({
        where: { id: 'd1', ownerId: 'u1', deletedAt: null },
      });
      const calls = prisma.document.update.mock.calls as unknown as [
        { where: { id: string }; data: Record<string, unknown> },
      ][];
      const [{ where, data }] = calls[0];
      expect(where).toEqual({ id: 'd1' });
      expect(Object.keys(data)).toEqual(['deletedAt']);
      expect(data.deletedAt).toBeInstanceOf(Date);
      expect(storage.deleteObject).not.toHaveBeenCalled();
    });

    it('returns 404 for a missing, foreign or already deleted Document', async () => {
      prisma.document.findFirst.mockResolvedValue(null);
      await expect(service.remove('u2', 'd1')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(prisma.document.update).not.toHaveBeenCalled();
    });
  });
});
