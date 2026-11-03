import { CorbeillePurgeService } from './corbeille-purge.service';

describe('CorbeillePurgeService', () => {
  const prisma = {
    document: {
      findMany: jest.fn(),
      delete: jest.fn(),
    },
  };
  const storage = {
    deleteObject: jest.fn(),
  };
  const config = { purgeSecret: 'secret', retentionDays: 30 };

  const service = new CorbeillePurgeService(
    prisma as never,
    storage as never,
    config,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('hard-deletes Documents soft-deleted past retention and removes MinIO objects', async () => {
    const now = new Date('2026-10-09T12:00:00.000Z');
    prisma.document.findMany.mockResolvedValue([
      { id: 'd-old', storageKey: 'users/u1/documents/d-old' },
    ]);
    storage.deleteObject.mockResolvedValue(undefined);
    prisma.document.delete.mockResolvedValue({});

    await expect(service.purgeExpired(now)).resolves.toEqual({
      purged: 1,
      failed: 0,
    });

    expect(prisma.document.findMany).toHaveBeenCalledWith({
      where: {
        deletedAt: {
          not: null,
          lte: new Date('2026-09-09T12:00:00.000Z'),
        },
      },
      select: { id: true, storageKey: true },
    });
    expect(storage.deleteObject).toHaveBeenCalledWith(
      'users/u1/documents/d-old',
    );
    expect(storage.deleteObject).toHaveBeenCalledWith(
      'users/u1/documents/d-old.apercu.jpg',
    );
    expect(prisma.document.delete).toHaveBeenCalledWith({
      where: { id: 'd-old' },
    });
  });

  it('empties only the owner Corbeille', async () => {
    prisma.document.findMany.mockResolvedValue([
      { id: 'd1', storageKey: 'owners/u1/d1.pdf' },
    ]);
    storage.deleteObject.mockResolvedValue(undefined);
    prisma.document.delete.mockResolvedValue({});

    await expect(service.emptyForOwner('u1')).resolves.toEqual({
      purged: 1,
      failed: 0,
    });
    expect(prisma.document.findMany).toHaveBeenCalledWith({
      where: { ownerId: 'u1', deletedAt: { not: null } },
      select: { id: true, storageKey: true },
    });
  });

  it('does not select active Documents (deletedAt null)', async () => {
    prisma.document.findMany.mockResolvedValue([]);
    await service.purgeExpired(new Date('2026-10-09T12:00:00.000Z'));
    const where = (
      prisma.document.findMany.mock.calls[0] as unknown as [
        { where: { deletedAt: { not: null } } },
      ]
    )[0].where;
    expect(where.deletedAt.not).toBeNull();
  });

  it('counts a failure when storage or DB delete throws', async () => {
    prisma.document.findMany.mockResolvedValue([
      { id: 'd-bad', storageKey: 'users/u1/documents/d-bad' },
    ]);
    storage.deleteObject.mockRejectedValue(new Error('minio down'));

    await expect(
      service.purgeExpired(new Date('2026-10-09T12:00:00.000Z')),
    ).resolves.toEqual({ purged: 0, failed: 1 });
    expect(prisma.document.delete).not.toHaveBeenCalled();
  });
});
