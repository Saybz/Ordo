import { buildDocumentPreviewJpeg } from './document-preview-image';
import { DocumentReadingService } from './document-reading.service';
import type { TextExtractor } from './text-extractor';

jest.mock('./document-preview-image', () => ({
  previewStorageKey: (key: string) => `${key}.apercu.jpg`,
  buildDocumentPreviewJpeg: jest.fn(),
}));

describe('DocumentReadingService', () => {
  const prisma = {
    document: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
    documentPage: {
      deleteMany: jest.fn(),
      createMany: jest.fn(),
      findMany: jest.fn(),
    },
    $transaction: jest.fn(),
  };
  const storage = {
    getObject: jest.fn(),
    putObject: jest.fn(),
  };
  const extract = jest.fn();
  const extractor: TextExtractor = { extract };

  const service = new DocumentReadingService(
    prisma as never,
    storage as never,
    extractor,
  );

  const doc = {
    id: 'd1',
    storageKey: 'users/u1/documents/d1',
    mimeType: 'application/pdf',
    readingStatus: 'en_analyse' as const,
    deletedAt: null,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.$transaction.mockImplementation((ops: Promise<unknown>[]) =>
      Promise.all(ops),
    );
    prisma.documentPage.deleteMany.mockResolvedValue({ count: 0 });
    prisma.documentPage.createMany.mockResolvedValue({ count: 0 });
    prisma.document.update.mockResolvedValue(doc);
    storage.putObject.mockResolvedValue(undefined);
    jest.mocked(buildDocumentPreviewJpeg).mockResolvedValue(Buffer.from('jpg'));
  });

  describe('process', () => {
    it('stores pages and marks the Document pret when text is found', async () => {
      prisma.document.findFirst.mockResolvedValue(doc);
      storage.getObject.mockResolvedValue(Buffer.from('%PDF'));
      extract.mockResolvedValue([
        { page: 1, text: '  Bail  ' },
        { page: 2, text: '   ' },
      ]);

      await service.process('d1');

      expect(storage.getObject).toHaveBeenCalledWith(doc.storageKey);
      expect(extract).toHaveBeenCalledWith(
        Buffer.from('%PDF'),
        'application/pdf',
      );
      expect(storage.putObject).toHaveBeenCalledWith(
        'users/u1/documents/d1.apercu.jpg',
        Buffer.from('jpg'),
        'image/jpeg',
      );
      expect(prisma.documentPage.deleteMany).toHaveBeenCalledWith({
        where: { documentId: 'd1' },
      });
      expect(prisma.documentPage.createMany).toHaveBeenCalledWith({
        data: [
          { documentId: 'd1', page: 1, text: '  Bail  ' },
          { documentId: 'd1', page: 2, text: '   ' },
        ],
      });
      expect(prisma.document.update).toHaveBeenCalledWith({
        where: { id: 'd1' },
        data: { readingStatus: 'pret' },
      });
    });

    it('marks illisible when extraction yields no useful text', async () => {
      prisma.document.findFirst.mockResolvedValue(doc);
      storage.getObject.mockResolvedValue(Buffer.from('%PDF'));
      extract.mockResolvedValue([{ page: 1, text: '  \n\t  ' }]);

      await service.process('d1');

      expect(prisma.document.update).toHaveBeenCalledWith({
        where: { id: 'd1' },
        data: { readingStatus: 'illisible' },
      });
      expect(prisma.documentPage.createMany).toHaveBeenCalled();
    });

    it('marks illisible when extraction throws', async () => {
      prisma.document.findFirst.mockResolvedValue(doc);
      storage.getObject.mockResolvedValue(Buffer.from('bad'));
      extract.mockRejectedValue(new Error('corrupt'));

      await service.process('d1');

      expect(prisma.documentPage.deleteMany).toHaveBeenCalledWith({
        where: { documentId: 'd1' },
      });
      expect(prisma.documentPage.createMany).not.toHaveBeenCalled();
      expect(prisma.document.update).toHaveBeenCalledWith({
        where: { id: 'd1' },
        data: { readingStatus: 'illisible' },
      });
    });

    it('embeds stored pages and still finishes when that fails', async () => {
      const embeddings = {
        embedDocument: jest
          .fn()
          .mockRejectedValueOnce(new Error('down'))
          .mockResolvedValueOnce(undefined),
      };
      const withEmbeddings = new DocumentReadingService(
        prisma as never,
        storage as never,
        extractor,
        embeddings as never,
      );
      prisma.document.findFirst.mockResolvedValue(doc);
      storage.getObject.mockResolvedValue(Buffer.from('%PDF'));
      extract.mockResolvedValue([{ page: 1, text: 'Bail' }]);

      await expect(withEmbeddings.process('d1')).resolves.toBeUndefined();
      expect(embeddings.embedDocument).toHaveBeenCalledWith('d1');
      expect(prisma.document.update).toHaveBeenCalledWith({
        where: { id: 'd1' },
        data: { readingStatus: 'pret' },
      });

      await withEmbeddings.process('d1');
      expect(embeddings.embedDocument).toHaveBeenCalledTimes(2);
    });

    it('raises Alertes before marking pret, and still finishes if that fails', async () => {
      const readingAlertes = {
        raise: jest
          .fn()
          .mockRejectedValueOnce(new Error('down'))
          .mockResolvedValueOnce(undefined),
      };
      const withAlertes = new DocumentReadingService(
        prisma as never,
        storage as never,
        extractor,
        null,
        readingAlertes as never,
      );
      prisma.document.findFirst.mockResolvedValue(doc);
      storage.getObject.mockResolvedValue(Buffer.from('%PDF'));
      extract.mockResolvedValue([{ page: 1, text: 'Reste à payer 320 euros' }]);

      await expect(withAlertes.process('d1')).resolves.toBeUndefined();
      expect(readingAlertes.raise).toHaveBeenCalledWith('d1');
      expect(prisma.document.update).toHaveBeenNthCalledWith(1, {
        where: { id: 'd1' },
        data: { readingStatus: 'en_analyse' },
      });
      expect(prisma.document.update).toHaveBeenLastCalledWith({
        where: { id: 'd1' },
        data: { readingStatus: 'pret' },
      });

      await withAlertes.process('d1');
      expect(readingAlertes.raise).toHaveBeenCalledTimes(2);
    });

    it('does not raise Alertes when the Document is illisible', async () => {
      const readingAlertes = { raise: jest.fn() };
      const withAlertes = new DocumentReadingService(
        prisma as never,
        storage as never,
        extractor,
        null,
        readingAlertes as never,
      );
      prisma.document.findFirst.mockResolvedValue(doc);
      storage.getObject.mockResolvedValue(Buffer.from('%PDF'));
      extract.mockResolvedValue([{ page: 1, text: '   ' }]);

      await withAlertes.process('d1');

      expect(readingAlertes.raise).not.toHaveBeenCalled();
      expect(prisma.document.update).toHaveBeenCalledWith({
        where: { id: 'd1' },
        data: { readingStatus: 'illisible' },
      });
    });

    it('raises a Notice before marking pret and clears it when illisible', async () => {
      const readingNotices = { raise: jest.fn(), clear: jest.fn() };
      const withNotice = new DocumentReadingService(
        prisma as never,
        storage as never,
        extractor,
        null,
        null,
        readingNotices as never,
      );
      prisma.document.findFirst.mockResolvedValue(doc);
      storage.getObject.mockResolvedValue(Buffer.from('%PDF'));
      extract.mockResolvedValue([{ page: 1, text: 'Facture EDF' }]);

      await withNotice.process('d1');

      expect(readingNotices.raise).toHaveBeenCalledWith('d1');
      expect(readingNotices.clear).not.toHaveBeenCalled();
      expect(prisma.document.update).toHaveBeenLastCalledWith({
        where: { id: 'd1' },
        data: { readingStatus: 'pret' },
      });

      extract.mockResolvedValue([{ page: 1, text: '   ' }]);
      await withNotice.process('d1');
      expect(readingNotices.clear).toHaveBeenCalledWith('d1');
      expect(readingNotices.raise).toHaveBeenCalledTimes(1);
    });

    it('proposes a Rangement after the Notice, and still finishes if that fails', async () => {
      const order: string[] = [];
      const readingNotices = {
        raise: jest.fn(() => {
          order.push('notice');
          return Promise.resolve();
        }),
        clear: jest.fn(),
      };
      const rangements = {
        propose: jest.fn(() => {
          order.push('rangement');
          return Promise.reject(new Error('down'));
        }),
      };
      const withRangement = new DocumentReadingService(
        prisma as never,
        storage as never,
        extractor,
        null,
        null,
        readingNotices as never,
        rangements as never,
      );
      prisma.document.findFirst.mockResolvedValue(doc);
      storage.getObject.mockResolvedValue(Buffer.from('%PDF'));
      extract.mockResolvedValue([{ page: 1, text: 'Avis d’impôt' }]);

      await withRangement.process('d1');

      expect(order).toEqual(['notice', 'rangement']);
      expect(prisma.document.update).toHaveBeenLastCalledWith({
        where: { id: 'd1' },
        data: { readingStatus: 'pret' },
      });
    });

    it('does nothing when the Document is missing or in Corbeille', async () => {
      prisma.document.findFirst.mockResolvedValue(null);

      await service.process('missing');

      expect(storage.getObject).not.toHaveBeenCalled();
      expect(prisma.document.update).not.toHaveBeenCalled();
    });
  });

  describe('copyPages', () => {
    it('duplicates source pages onto the target Document', async () => {
      prisma.documentPage.findMany.mockResolvedValue([
        { documentId: 'd1', page: 1, text: 'A' },
        { documentId: 'd1', page: 2, text: 'B' },
      ]);

      await service.copyPages('d1', 'd2');

      expect(prisma.documentPage.createMany).toHaveBeenCalledWith({
        data: [
          { documentId: 'd2', page: 1, text: 'A' },
          { documentId: 'd2', page: 2, text: 'B' },
        ],
      });
    });

    it('skips createMany when the source has no pages', async () => {
      prisma.documentPage.findMany.mockResolvedValue([]);

      await service.copyPages('d1', 'd2');

      expect(prisma.documentPage.createMany).not.toHaveBeenCalled();
    });
  });

  describe('resumePending', () => {
    it('schedules process for every active Document still en_analyse', async () => {
      prisma.document.findMany.mockResolvedValue([{ id: 'd1' }, { id: 'd2' }]);
      const processSpy = jest
        .spyOn(service, 'process')
        .mockResolvedValue(undefined);

      await service.resumePending();

      expect(prisma.document.findMany).toHaveBeenCalledWith({
        where: { readingStatus: 'en_analyse', deletedAt: null },
        select: { id: true },
      });
      expect(processSpy).toHaveBeenCalledWith('d1');
      expect(processSpy).toHaveBeenCalledWith('d2');
      processSpy.mockRestore();
    });
  });
});
