import { BadRequestException, NotFoundException } from '@nestjs/common';
import { demarcheStepLimit } from '@ordo/shared-types';
import { DemarchesService } from './demarches.service';

const at = new Date('2026-10-16T10:00:00.000Z');
const atIso = '2026-10-16T10:00:00.000Z';

const docRow = {
  id: 'd1',
  title: 'Avis',
  readingStatus: 'pret' as const,
  favori: false,
  mimeType: 'application/pdf',
  sizeBytes: 100,
  originalFilename: 'avis.pdf',
  folderId: null,
  openedAt: null,
  source: 'manuel' as const,
  createdAt: at,
  updatedAt: at,
};

const ownedRow = {
  id: 'm1',
  name: 'Impôts',
  dueOn: null as Date | null,
  state: 'en_cours' as const,
  updatedAt: at,
  steps: [] as {
    id: string;
    label: string;
    position: number;
    doneAt: Date | null;
  }[],
  _count: { documents: 0 },
};

function detailWithSteps(
  steps: { id: string; label: string; position: number; doneAt: Date | null }[],
) {
  return {
    id: 'm1',
    name: 'Impôts',
    dueOn: null,
    state: 'en_cours' as const,
    updatedAt: at,
    steps,
    documents: [] as { addedAt: Date; document: typeof docRow }[],
  };
}

describe('DemarchesService', () => {
  const prisma = {
    demarche: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    demarcheDocument: {
      upsert: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      delete: jest.fn(),
    },
    document: {
      findFirst: jest.fn(),
    },
    demarcheStep: {
      count: jest.fn(),
      aggregate: jest.fn(),
      create: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    $transaction: jest.fn(async (ops) => Promise.all(ops)),
  };
  const alertes = {
    listOpenForDocuments: jest.fn().mockResolvedValue([]),
  };

  const service = new DemarchesService(prisma as never, alertes as never);

  beforeEach(() => {
    jest.clearAllMocks();
    alertes.listOpenForDocuments.mockResolvedValue([]);
  });

  describe('create', () => {
    it('creates a Demarche with trimmed name and optional dueOn', async () => {
      prisma.demarche.create.mockResolvedValue({
        id: 'm1',
        name: 'Impôts 2026',
        dueOn: new Date('2026-05-31T00:00:00.000Z'),
        state: 'en_cours',
        updatedAt: at,
      });

      await expect(
        service.create('u1', {
          name: ' Impôts 2026 ',
          dueOn: '2026-05-31',
        }),
      ).resolves.toEqual({
        id: 'm1',
        name: 'Impôts 2026',
        dueOn: '2026-05-31',
        nextAction: null,
        state: 'en_cours',
        updatedAt: atIso,
        documentCount: 0,
      });

      expect(prisma.demarche.create).toHaveBeenCalledWith({
        data: {
          ownerId: 'u1',
          name: 'Impôts 2026',
          dueOn: new Date('2026-05-31T00:00:00.000Z'),
        },
      });
    });
  });

  describe('list', () => {
    it('orders en_cours by closest dueOn, then no-deadline by name, then terminee by name', async () => {
      prisma.demarche.findMany.mockResolvedValue([
        {
          id: 't1',
          name: 'Z terminée',
          dueOn: new Date('2026-01-01T00:00:00.000Z'),
          state: 'terminee',
          updatedAt: at,
          steps: [],
          _count: { documents: 0 },
        },
        {
          id: 'e2',
          name: 'Sans date',
          dueOn: null,
          state: 'en_cours',
          updatedAt: at,
          steps: [],
          _count: { documents: 2 },
        },
        {
          id: 'e1',
          name: 'Plus loin',
          dueOn: new Date('2026-12-01T00:00:00.000Z'),
          state: 'en_cours',
          updatedAt: at,
          steps: [],
          _count: { documents: 1 },
        },
        {
          id: 'e0',
          name: 'Proche',
          dueOn: new Date('2026-06-01T00:00:00.000Z'),
          state: 'en_cours',
          updatedAt: at,
          steps: [],
          _count: { documents: 0 },
        },
        {
          id: 't0',
          name: 'A terminée',
          dueOn: null,
          state: 'terminee',
          updatedAt: at,
          steps: [],
          _count: { documents: 3 },
        },
      ]);

      const list = await service.list('u1');
      expect(list.map((d) => d.id)).toEqual(['e0', 'e1', 'e2', 't0', 't1']);
      expect(list.map((d) => d.documentCount)).toEqual([0, 1, 2, 3, 0]);
    });
  });

  describe('get', () => {
    it('returns Documents outside Corbeille in added order, with their open Alertes', async () => {
      prisma.demarche.findFirst.mockResolvedValue({
        id: 'm1',
        name: 'Impôts',
        dueOn: null,
        state: 'en_cours',
        updatedAt: at,
        steps: [],
        documents: [
          {
            addedAt: new Date('2026-10-01T00:00:00.000Z'),
            document: { ...docRow, id: 'd1', title: 'Premier' },
          },
          {
            addedAt: new Date('2026-10-02T00:00:00.000Z'),
            document: { ...docRow, id: 'd2', title: 'Second' },
          },
        ],
      });
      alertes.listOpenForDocuments.mockResolvedValue([
        {
          id: 'a1',
          documentId: 'd1',
          page: 1,
          message: 'Échéance',
          priority: 'urgente',
          dueOn: '2026-05-01',
          dismissedAt: null,
          createdAt: atIso,
        },
      ]);

      const detail = await service.get('u1', 'm1');

      expect(detail.documents.map((d) => d.id)).toEqual(['d1', 'd2']);
      expect(detail.documents[0]?.addedAt).toBe('2026-10-01T00:00:00.000Z');
      expect(alertes.listOpenForDocuments).toHaveBeenCalledWith('u1', [
        'd1',
        'd2',
      ]);
      expect(detail.alertes).toHaveLength(1);
      expect(prisma.demarche.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'm1', ownerId: 'u1' },
        }),
      );
    });

    it('returns 404 when the Demarche is not owned', async () => {
      prisma.demarche.findFirst.mockResolvedValue(null);
      await expect(service.get('u1', 'other')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('renames, clears dueOn, and changes state', async () => {
      prisma.demarche.findFirst.mockResolvedValue({
        id: 'm1',
        name: 'Old',
        dueOn: new Date('2026-05-31T00:00:00.000Z'),
        state: 'en_cours',
        updatedAt: at,
        steps: [],
        _count: { documents: 1 },
      });
      prisma.demarche.update.mockResolvedValue({
        id: 'm1',
        name: 'Nouveau',
        dueOn: null,
        state: 'terminee',
        updatedAt: at,
      });

      await expect(
        service.update('u1', 'm1', {
          name: ' Nouveau ',
          dueOn: null,
          state: 'terminee',
        }),
      ).resolves.toMatchObject({
        name: 'Nouveau',
        dueOn: null,
        state: 'terminee',
      });

      expect(prisma.demarche.update).toHaveBeenCalledWith({
        where: { id: 'm1' },
        data: {
          name: 'Nouveau',
          dueOn: null,
          state: 'terminee',
        },
      });
    });

    it('reopens a finished Demarche', async () => {
      prisma.demarche.findFirst.mockResolvedValue({
        id: 'm1',
        name: 'CAF',
        dueOn: null,
        state: 'terminee',
        updatedAt: at,
        steps: [],
        _count: { documents: 0 },
      });
      prisma.demarche.update.mockResolvedValue({
        id: 'm1',
        name: 'CAF',
        dueOn: null,
        state: 'en_cours',
        updatedAt: at,
      });

      await expect(
        service.update('u1', 'm1', { state: 'en_cours' }),
      ).resolves.toMatchObject({ state: 'en_cours' });
    });
  });

  describe('delete', () => {
    it('deletes the Demarche without touching Documents', async () => {
      prisma.demarche.findFirst.mockResolvedValue({
        id: 'm1',
        name: 'Impôts',
        dueOn: null,
        state: 'en_cours',
        updatedAt: at,
        steps: [],
        _count: { documents: 2 },
      });
      prisma.demarche.delete.mockResolvedValue({});

      await service.delete('u1', 'm1');

      expect(prisma.demarche.delete).toHaveBeenCalledWith({
        where: { id: 'm1' },
      });
      expect(prisma.document.findFirst).not.toHaveBeenCalled();
    });
  });

  describe('addDocument', () => {
    it('links an owned active Document and returns the detail', async () => {
      prisma.demarche.findFirst
        .mockResolvedValueOnce({
          id: 'm1',
          name: 'Impôts',
          dueOn: null,
          state: 'en_cours',
          updatedAt: at,
          steps: [],
          _count: { documents: 0 },
        })
        .mockResolvedValueOnce({
          id: 'm1',
          name: 'Impôts',
          dueOn: null,
          state: 'en_cours',
          updatedAt: at,
          steps: [],
          documents: [
            {
              addedAt: at,
              document: docRow,
            },
          ],
        });
      prisma.document.findFirst.mockResolvedValue({ id: 'd1' });
      prisma.demarcheDocument.upsert.mockResolvedValue({});

      const detail = await service.addDocument('u1', 'm1', {
        documentId: 'd1',
      });

      expect(prisma.demarcheDocument.upsert).toHaveBeenCalledWith({
        where: {
          demarcheId_documentId: { demarcheId: 'm1', documentId: 'd1' },
        },
        create: { demarcheId: 'm1', documentId: 'd1' },
        update: {},
      });
      expect(detail.documents).toHaveLength(1);
    });

    it('is idempotent when the Document is already linked', async () => {
      prisma.demarche.findFirst
        .mockResolvedValueOnce({
          id: 'm1',
          name: 'Impôts',
          dueOn: null,
          state: 'en_cours',
          updatedAt: at,
          steps: [],
          _count: { documents: 1 },
        })
        .mockResolvedValueOnce({
          id: 'm1',
          name: 'Impôts',
          dueOn: null,
          state: 'en_cours',
          updatedAt: at,
          steps: [],
          documents: [{ addedAt: at, document: docRow }],
        });
      prisma.document.findFirst.mockResolvedValue({ id: 'd1' });
      prisma.demarcheDocument.upsert.mockResolvedValue({});

      await service.addDocument('u1', 'm1', { documentId: 'd1' });
      expect(prisma.demarcheDocument.upsert).toHaveBeenCalledWith(
        expect.objectContaining({ update: {} }),
      );
    });

    it('returns 404 for a Document in Corbeille or owned by another User', async () => {
      prisma.demarche.findFirst.mockResolvedValue({
        id: 'm1',
        name: 'Impôts',
        dueOn: null,
        state: 'en_cours',
        updatedAt: at,
        steps: [],
        _count: { documents: 0 },
      });
      prisma.document.findFirst.mockResolvedValue(null);

      await expect(
        service.addDocument('u1', 'm1', { documentId: 'gone' }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.demarcheDocument.upsert).not.toHaveBeenCalled();
    });
  });

  describe('removeDocument', () => {
    it('unlinks a Document and returns the detail', async () => {
      prisma.demarche.findFirst
        .mockResolvedValueOnce({
          id: 'm1',
          name: 'Impôts',
          dueOn: null,
          state: 'en_cours',
          updatedAt: at,
          steps: [],
          _count: { documents: 1 },
        })
        .mockResolvedValueOnce({
          id: 'm1',
          name: 'Impôts',
          dueOn: null,
          state: 'en_cours',
          updatedAt: at,
          steps: [],
          documents: [],
        });
      prisma.demarcheDocument.findUnique.mockResolvedValue({
        demarcheId: 'm1',
        documentId: 'd1',
      });
      prisma.demarcheDocument.delete.mockResolvedValue({});

      const detail = await service.removeDocument('u1', 'm1', 'd1');

      expect(prisma.demarcheDocument.delete).toHaveBeenCalledWith({
        where: {
          demarcheId_documentId: { demarcheId: 'm1', documentId: 'd1' },
        },
      });
      expect(detail.documents).toEqual([]);
    });

    it('returns 404 when the Document is not in the Demarche', async () => {
      prisma.demarche.findFirst.mockResolvedValue({
        id: 'm1',
        name: 'Impôts',
        dueOn: null,
        state: 'en_cours',
        updatedAt: at,
        steps: [],
        _count: { documents: 0 },
      });
      prisma.demarcheDocument.findUnique.mockResolvedValue(null);

      await expect(
        service.removeDocument('u1', 'm1', 'd1'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('listForDocument', () => {
    it('returns en_cours Demarches linked to the Document', async () => {
      prisma.demarcheDocument.findMany.mockResolvedValue([
        { demarche: { id: 'm1', name: 'Impôts' } },
        { demarche: { id: 'm2', name: 'CAF' } },
      ]);

      await expect(service.listForDocument('u1', 'd1')).resolves.toEqual([
        { id: 'm1', name: 'Impôts' },
        { id: 'm2', name: 'CAF' },
      ]);
    });
  });

  describe('suggestForDocument', () => {
    it('suggests open Demarches not already linked', async () => {
      prisma.demarche.findMany.mockResolvedValue([
        { id: 'm1', name: 'Impôts 2026' },
        { id: 'm2', name: 'Recherche emploi' },
      ]);
      prisma.demarcheDocument.findMany.mockResolvedValue([
        { demarche: { id: 'm1', name: 'Impôts 2026' } },
      ]);

      const suggestions = await service.suggestForDocument(
        'u1',
        'd1',
        { type: 'avis_imposition', summary: 'Avis d’impôt', facts: [] },
        'avis.pdf',
      );

      expect(suggestions.every((s) => s.id !== 'm1')).toBe(true);
      expect(suggestions.length).toBeLessThanOrEqual(2);
    });
  });

  describe('addStep', () => {
    it('appends a trimmed step and returns detail with nextAction', async () => {
      prisma.demarche.findFirst
        .mockResolvedValueOnce(ownedRow)
        .mockResolvedValueOnce(
          detailWithSteps([
            { id: 's1', label: 'cv à jour', position: 0, doneAt: null },
          ]),
        );
      prisma.demarcheStep.count.mockResolvedValue(0);
      prisma.demarcheStep.aggregate.mockResolvedValue({
        _max: { position: null },
      });
      prisma.demarcheStep.create.mockResolvedValue({});
      prisma.demarche.update.mockResolvedValue({});

      const detail = await service.addStep('u1', 'm1', {
        label: ' cv à jour ',
      });

      expect(prisma.demarcheStep.create).toHaveBeenCalledWith({
        data: { demarcheId: 'm1', label: 'cv à jour', position: 0 },
      });
      expect(detail.nextAction).toBe('cv à jour');
      expect(detail.steps).toHaveLength(1);
    });

    it('rejects when the step limit is reached', async () => {
      prisma.demarche.findFirst.mockResolvedValue(ownedRow);
      prisma.demarcheStep.count.mockResolvedValue(demarcheStepLimit);

      await expect(
        service.addStep('u1', 'm1', { label: 'Trop' }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.demarcheStep.create).not.toHaveBeenCalled();
    });

    it('rejects an empty label', async () => {
      prisma.demarche.findFirst.mockResolvedValue(ownedRow);

      await expect(
        service.addStep('u1', 'm1', { label: '   ' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('updateStep', () => {
    it('marks a step done and keeps doneAt when already done', async () => {
      const doneAt = new Date('2026-10-10T00:00:00.000Z');
      prisma.demarche.findFirst
        .mockResolvedValueOnce(ownedRow)
        .mockResolvedValueOnce(
          detailWithSteps([{ id: 's1', label: 'cv', position: 0, doneAt }]),
        );
      prisma.demarcheStep.findFirst.mockResolvedValue({
        id: 's1',
        label: 'cv',
        position: 0,
        doneAt,
      });
      prisma.demarcheStep.update.mockResolvedValue({});
      prisma.demarche.update.mockResolvedValue({});

      const detail = await service.updateStep('u1', 'm1', 's1', {
        done: true,
      });

      expect(prisma.demarcheStep.update).toHaveBeenCalledWith({
        where: { id: 's1' },
        data: { doneAt },
      });
      expect(detail.steps[0]?.doneAt).toBe(doneAt.toISOString());
    });

    it('reopens a done step', async () => {
      prisma.demarche.findFirst
        .mockResolvedValueOnce(ownedRow)
        .mockResolvedValueOnce(
          detailWithSteps([
            { id: 's1', label: 'cv', position: 0, doneAt: null },
          ]),
        );
      prisma.demarcheStep.findFirst.mockResolvedValue({
        id: 's1',
        label: 'cv',
        position: 0,
        doneAt: new Date('2026-10-10T00:00:00.000Z'),
      });
      prisma.demarcheStep.update.mockResolvedValue({});
      prisma.demarche.update.mockResolvedValue({});

      await service.updateStep('u1', 'm1', 's1', { done: false });

      expect(prisma.demarcheStep.update).toHaveBeenCalledWith({
        where: { id: 's1' },
        data: { doneAt: null },
      });
    });

    it('renames a step', async () => {
      prisma.demarche.findFirst
        .mockResolvedValueOnce(ownedRow)
        .mockResolvedValueOnce(
          detailWithSteps([
            { id: 's1', label: 'Nouveau', position: 0, doneAt: null },
          ]),
        );
      prisma.demarcheStep.findFirst.mockResolvedValue({
        id: 's1',
        label: 'cv',
        position: 0,
        doneAt: null,
      });
      prisma.demarcheStep.update.mockResolvedValue({});
      prisma.demarche.update.mockResolvedValue({});

      await service.updateStep('u1', 'm1', 's1', { label: ' Nouveau ' });

      expect(prisma.demarcheStep.update).toHaveBeenCalledWith({
        where: { id: 's1' },
        data: { label: 'Nouveau' },
      });
    });

    it('returns detail unchanged when the patch is empty', async () => {
      prisma.demarche.findFirst
        .mockResolvedValueOnce(ownedRow)
        .mockResolvedValueOnce(
          detailWithSteps([
            { id: 's1', label: 'cv', position: 0, doneAt: null },
          ]),
        );
      prisma.demarcheStep.findFirst.mockResolvedValue({
        id: 's1',
        label: 'cv',
        position: 0,
        doneAt: null,
      });

      const detail = await service.updateStep('u1', 'm1', 's1', {});
      expect(detail.steps[0]?.label).toBe('cv');
      expect(prisma.demarcheStep.update).not.toHaveBeenCalled();
    });

    it('returns 404 when the step is missing', async () => {
      prisma.demarche.findFirst.mockResolvedValue(ownedRow);
      prisma.demarcheStep.findFirst.mockResolvedValue(null);

      await expect(
        service.updateStep('u1', 'm1', 'gone', { done: true }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('removeStep', () => {
    it('deletes a step and reindexes positions', async () => {
      prisma.demarche.findFirst
        .mockResolvedValueOnce(ownedRow)
        .mockResolvedValueOnce(
          detailWithSteps([
            { id: 's2', label: 'offres', position: 0, doneAt: null },
          ]),
        );
      prisma.demarcheStep.findFirst.mockResolvedValue({
        id: 's1',
        label: 'cv',
        position: 0,
        doneAt: null,
      });
      prisma.demarcheStep.delete.mockResolvedValue({});
      prisma.demarcheStep.findMany.mockResolvedValue([{ id: 's2' }]);
      prisma.demarcheStep.update.mockResolvedValue({});
      prisma.demarche.update.mockResolvedValue({});

      const detail = await service.removeStep('u1', 'm1', 's1');

      expect(prisma.demarcheStep.delete).toHaveBeenCalledWith({
        where: { id: 's1' },
      });
      expect(prisma.demarcheStep.update).toHaveBeenCalledWith({
        where: { id: 's2' },
        data: { position: 0 },
      });
      expect(detail.steps.map((s) => s.id)).toEqual(['s2']);
    });
  });

  describe('reorderSteps', () => {
    it('rewrites positions from stepIds', async () => {
      prisma.demarche.findFirst
        .mockResolvedValueOnce(ownedRow)
        .mockResolvedValueOnce(
          detailWithSteps([
            { id: 's2', label: 'b', position: 0, doneAt: null },
            { id: 's1', label: 'a', position: 1, doneAt: null },
          ]),
        );
      prisma.demarcheStep.findMany.mockResolvedValue([
        { id: 's1' },
        { id: 's2' },
      ]);
      prisma.demarcheStep.update.mockResolvedValue({});
      prisma.demarche.update.mockResolvedValue({});

      await service.reorderSteps('u1', 'm1', { stepIds: ['s2', 's1'] });

      expect(prisma.$transaction).toHaveBeenCalled();
      expect(prisma.demarcheStep.update).toHaveBeenCalledWith({
        where: { id: 's2' },
        data: { position: 0 },
      });
      expect(prisma.demarcheStep.update).toHaveBeenCalledWith({
        where: { id: 's1' },
        data: { position: 1 },
      });
    });

    it('rejects a partial or duplicate stepIds list', async () => {
      prisma.demarche.findFirst.mockResolvedValue(ownedRow);
      prisma.demarcheStep.findMany.mockResolvedValue([
        { id: 's1' },
        { id: 's2' },
      ]);

      await expect(
        service.reorderSteps('u1', 'm1', { stepIds: ['s1'] }),
      ).rejects.toBeInstanceOf(BadRequestException);
      await expect(
        service.reorderSteps('u1', 'm1', { stepIds: ['s1', 's1'] }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('update empty patch', () => {
    it('returns the summary without writing when nothing changes', async () => {
      prisma.demarche.findFirst.mockResolvedValue({
        ...ownedRow,
        steps: [{ id: 's1', label: 'cv', position: 0, doneAt: null }],
        _count: { documents: 1 },
      });

      await expect(service.update('u1', 'm1', {})).resolves.toMatchObject({
        id: 'm1',
        nextAction: 'cv',
        documentCount: 1,
      });
      expect(prisma.demarche.update).not.toHaveBeenCalled();
    });
  });
});
