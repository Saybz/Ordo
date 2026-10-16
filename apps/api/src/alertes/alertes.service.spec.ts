import { NotFoundException } from '@nestjs/common';
import { AlertesService } from './alertes.service';

describe('AlertesService', () => {
  const prisma = {
    document: { findFirst: jest.fn() },
    alerte: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    $transaction: jest.fn((ops: Promise<unknown>[]) => Promise.all(ops)),
  };
  const service = new AlertesService(prisma as never);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates an Alerte on an owned active Document', async () => {
    prisma.document.findFirst.mockResolvedValue({ id: 'd1' });
    prisma.alerte.create.mockResolvedValue({
      id: 'a1',
      documentId: 'd1',
      page: 2,
      message: 'Échéance mentionnée',
      priority: 'a_noter' as const,
      dueOn: null,
      dismissedAt: null,
      createdAt: new Date('2026-10-09T12:00:00.000Z'),
    });

    await expect(
      service.create('u1', {
        documentId: 'd1',
        page: 2,
        message: ' Échéance mentionnée ',
      }),
    ).resolves.toEqual({
      id: 'a1',
      documentId: 'd1',
      page: 2,
      message: 'Échéance mentionnée',
      priority: 'a_noter',
      dueOn: null,
      dismissedAt: null,
      createdAt: '2026-10-09T12:00:00.000Z',
    });

    expect(prisma.document.findFirst).toHaveBeenCalledWith({
      where: { id: 'd1', ownerId: 'u1', deletedAt: null },
      select: { id: true },
    });
  });

  it('rejects creating an Alerte on a Document not owned', async () => {
    prisma.document.findFirst.mockResolvedValue(null);
    await expect(
      service.create('u1', {
        documentId: 'other',
        page: 1,
        message: 'x',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.alerte.create).not.toHaveBeenCalled();
  });

  it('lists only open Alertes on active Documents', async () => {
    prisma.alerte.findMany.mockResolvedValue([]);
    await service.listOpen('u1');
    expect(prisma.alerte.findMany).toHaveBeenCalledWith({
      where: {
        ownerId: 'u1',
        dismissedAt: null,
        document: { deletedAt: null },
      },
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
    });
  });

  it('lists open Alertes for given Documents only', async () => {
    prisma.alerte.findMany.mockResolvedValue([]);
    await service.listOpenForDocuments('u1', ['d1', 'd2']);
    expect(prisma.alerte.findMany).toHaveBeenCalledWith({
      where: {
        ownerId: 'u1',
        dismissedAt: null,
        documentId: { in: ['d1', 'd2'] },
        document: { deletedAt: null },
      },
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
    });
  });

  it('skips the query when no Document ids are given', async () => {
    await expect(service.listOpenForDocuments('u1', [])).resolves.toEqual([]);
    expect(prisma.alerte.findMany).not.toHaveBeenCalled();
  });

  it('returns urgent Alertes before the others', async () => {
    prisma.alerte.findMany.mockResolvedValue([
      {
        id: 'note',
        documentId: 'd1',
        page: 1,
        message: 'Quittance',
        priority: 'a_noter',
        dueOn: null,
        dismissedAt: null,
        createdAt: new Date('2026-10-12T12:00:00.000Z'),
      },
      {
        id: 'due',
        documentId: 'd1',
        page: 2,
        message: 'Reste à payer',
        priority: 'urgente',
        dueOn: null,
        dismissedAt: null,
        createdAt: new Date('2026-10-11T12:00:00.000Z'),
      },
    ]);

    const result = await service.listOpen('u1');

    expect(result.map((alerte) => alerte.id)).toEqual(['due', 'note']);
  });

  it('lists the nearer deadline first, an undated urgente after, then notes', async () => {
    prisma.alerte.findMany.mockResolvedValue([
      {
        id: 'december',
        documentId: 'd1',
        page: 1,
        message: 'Décembre',
        priority: 'urgente',
        dueOn: new Date('2026-12-05T00:00:00.000Z'),
        dismissedAt: null,
        createdAt: new Date('2026-10-12T12:00:00.000Z'),
      },
      {
        id: 'note',
        documentId: 'd2',
        page: 1,
        message: 'Renouveler',
        priority: 'a_noter',
        dueOn: null,
        dismissedAt: null,
        createdAt: new Date('2026-10-12T13:00:00.000Z'),
      },
      {
        id: 'november',
        documentId: 'd3',
        page: 1,
        message: 'Novembre',
        priority: 'urgente',
        dueOn: new Date('2026-11-20T00:00:00.000Z'),
        dismissedAt: null,
        createdAt: new Date('2026-10-10T12:00:00.000Z'),
      },
      {
        id: 'undated',
        documentId: 'd4',
        page: 1,
        message: 'Somme due',
        priority: 'urgente',
        dueOn: null,
        dismissedAt: null,
        createdAt: new Date('2026-10-13T12:00:00.000Z'),
      },
    ]);

    const result = await service.listOpen('u1');

    expect(result.map((alerte) => alerte.id)).toEqual([
      'november',
      'december',
      'undated',
      'note',
    ]);
    expect(result[0]?.dueOn).toBe('2026-11-20');
  });

  it('replaces open Alertes of an owned Document', async () => {
    prisma.document.findFirst.mockResolvedValue({ id: 'd1' });
    prisma.alerte.updateMany.mockResolvedValue({ count: 1 });
    prisma.alerte.create.mockResolvedValue({ id: 'a2' });

    await service.replaceForDocument('u1', 'd1', [
      { page: 1, message: ' Date limite le 15 avril ', priority: 'urgente' },
    ]);

    const updateManyArgs = prisma.alerte.updateMany.mock
      .calls[0] as unknown as [
      {
        where: { documentId: string; ownerId: string; dismissedAt: null };
        data: { dismissedAt: Date };
      },
    ];
    expect(updateManyArgs[0].where).toEqual({
      documentId: 'd1',
      ownerId: 'u1',
      dismissedAt: null,
    });
    expect(updateManyArgs[0].data.dismissedAt).toBeInstanceOf(Date);
    expect(prisma.alerte.create).toHaveBeenCalledWith({
      data: {
        documentId: 'd1',
        ownerId: 'u1',
        page: 1,
        message: 'Date limite le 15 avril',
        priority: 'urgente',
        dueOn: null,
      },
    });
  });

  it('does not replace Alertes of a Document not owned', async () => {
    prisma.document.findFirst.mockResolvedValue(null);
    await service.replaceForDocument('u1', 'other', []);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('dismisses an open Alerte', async () => {
    prisma.alerte.findFirst.mockResolvedValue({
      id: 'a1',
      documentId: 'd1',
      page: 1,
      message: 'x',
      priority: 'a_noter' as const,
      dueOn: null,
      dismissedAt: null,
      createdAt: new Date('2026-10-09T12:00:00.000Z'),
    });
    prisma.alerte.update.mockResolvedValue({
      id: 'a1',
      documentId: 'd1',
      page: 1,
      message: 'x',
      priority: 'a_noter' as const,
      dueOn: null,
      dismissedAt: new Date('2026-10-09T13:00:00.000Z'),
      createdAt: new Date('2026-10-09T12:00:00.000Z'),
    });

    const result = await service.dismiss('u1', 'a1');
    expect(result.dismissedAt).toBe('2026-10-09T13:00:00.000Z');
    expect(prisma.alerte.update).toHaveBeenCalledTimes(1);
    const updateArgs = prisma.alerte.update.mock.calls[0] as unknown as [
      { where: { id: string }; data: { dismissedAt: Date } },
    ];
    expect(updateArgs[0].where).toEqual({ id: 'a1' });
    expect(updateArgs[0].data.dismissedAt).toBeInstanceOf(Date);
  });

  it('returns 404 when dismissing an Alerte not owned', async () => {
    prisma.alerte.findFirst.mockResolvedValue(null);
    await expect(service.dismiss('u1', 'missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
