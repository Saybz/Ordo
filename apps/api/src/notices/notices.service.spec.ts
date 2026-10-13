import { NotFoundException } from '@nestjs/common';
import { NoticesService } from './notices.service';

describe('NoticesService', () => {
  const notice = {
    findFirst: jest.fn(),
    deleteMany: jest.fn(),
    create: jest.fn(),
  };
  const prisma = {
    notice,
    noticeFact: { deleteMany: jest.fn() },
    document: { findFirst: jest.fn() },
    $transaction: jest.fn(
      (run: (tx: { notice: typeof notice }) => Promise<void>) =>
        run({ notice }),
    ),
  };
  const service = new NoticesService(prisma as never);

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.document.findFirst.mockResolvedValue({ id: 'd1' });
  });

  it('returns null when the Document has no Notice', async () => {
    prisma.notice.findFirst.mockResolvedValue(null);
    await expect(service.findForDocument('u1', 'd1')).resolves.toBeNull();
  });

  it('replaces the Notice and drops it on aucune', async () => {
    await service.replaceForDocument('u1', 'd1', {
      type: 'Facture',
      summary: null,
      facts: [{ label: 'Émetteur', value: 'EDF', page: 1 }],
    });
    expect(prisma.notice.deleteMany).toHaveBeenCalledWith({
      where: { documentId: 'd1', ownerId: 'u1' },
    });
    expect(prisma.notice.create).toHaveBeenCalledWith({
      data: {
        documentId: 'd1',
        ownerId: 'u1',
        type: 'Facture',
        summary: null,
        facts: {
          create: [{ label: 'Émetteur', value: 'EDF', page: 1, position: 0 }],
        },
      },
    });

    prisma.notice.create.mockClear();
    await service.replaceForDocument('u1', 'd1', null);
    expect(prisma.notice.create).not.toHaveBeenCalled();
  });

  it('does not write a Notice on a Document that is not owned', async () => {
    prisma.document.findFirst.mockResolvedValue(null);
    await service.replaceForDocument('u1', 'other', {
      type: 'Facture',
      summary: null,
      facts: [],
    });
    expect(prisma.notice.deleteMany).not.toHaveBeenCalled();
  });

  it('drops one fact and keeps the type and the summary', async () => {
    prisma.noticeFact.deleteMany.mockResolvedValue({ count: 1 });
    prisma.notice.findFirst.mockResolvedValue({
      type: 'Facture',
      summary: 'Reste 40 euros.',
      updatedAt: new Date('2026-10-13T16:00:00.000Z'),
      facts: [{ id: 'f2', label: 'Date', value: '2 mai', page: 1 }],
    });

    await expect(service.ignoreFact('u1', 'd1', 'f1')).resolves.toEqual({
      type: 'Facture',
      summary: 'Reste 40 euros.',
      updatedAt: '2026-10-13T16:00:00.000Z',
      facts: [{ id: 'f2', label: 'Date', value: '2 mai', page: 1 }],
    });
    expect(prisma.noticeFact.deleteMany).toHaveBeenCalledWith({
      where: {
        id: 'f1',
        documentId: 'd1',
        notice: { ownerId: 'u1', document: { deletedAt: null } },
      },
    });
    expect(prisma.notice.deleteMany).not.toHaveBeenCalled();
  });

  it('refuses a fact that is not on this Document', async () => {
    prisma.noticeFact.deleteMany.mockResolvedValue({ count: 0 });
    await expect(service.ignoreFact('u1', 'd1', 'nope')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
