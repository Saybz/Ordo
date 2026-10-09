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
    },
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
      orderBy: { createdAt: 'desc' },
    });
  });

  it('dismisses an open Alerte', async () => {
    prisma.alerte.findFirst.mockResolvedValue({
      id: 'a1',
      documentId: 'd1',
      page: 1,
      message: 'x',
      dismissedAt: null,
      createdAt: new Date('2026-10-09T12:00:00.000Z'),
    });
    prisma.alerte.update.mockResolvedValue({
      id: 'a1',
      documentId: 'd1',
      page: 1,
      message: 'x',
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
