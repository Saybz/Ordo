import { BadRequestException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  DocumentSearchService,
  toPrefixQuery,
} from './document-search.service';

describe('DocumentSearchService', () => {
  const prisma = {
    $queryRaw: jest.fn(),
    document: { findMany: jest.fn() },
  };
  const service = new DocumentSearchService(prisma as never);

  function storedDoc(id: string, title: string) {
    return {
      id,
      title,
      readingStatus: 'pret' as const,
      favori: false,
      mimeType: 'application/pdf',
      sizeBytes: 12,
      originalFilename: `${id}.pdf`,
      folderId: null,
      openedAt: null,
      storageKey: `users/u1/documents/${id}`,
      createdAt: new Date('2026-10-11T10:00:00.000Z'),
      updatedAt: new Date('2026-10-11T10:00:00.000Z'),
    };
  }

  function lastSql(): Prisma.Sql {
    const calls = prisma.$queryRaw.mock.calls as unknown as [Prisma.Sql][];
    return calls[calls.length - 1][0];
  }

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects a query without any word, without querying', async () => {
    await expect(service.search('u1', ' !? ')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });

  it('binds the owner and the query as SQL parameters', async () => {
    prisma.$queryRaw.mockResolvedValue([]);

    await service.search('u1', "  préavis'; DROP TABLE x  ");

    const sql = lastSql();
    expect(sql.values).toEqual(
      expect.arrayContaining([
        'u1',
        "préavis'; DROP TABLE x",
        'préavis:* & DROP:* & TABLE:* & x:*',
      ]),
    );
    expect(sql.sql).not.toContain('préavis');
    expect(sql.sql).toContain('"deletedAt" IS NULL');
  });

  it('returns no results without loading Documents when nothing matches', async () => {
    prisma.$queryRaw.mockResolvedValue([]);

    await expect(service.search('u1', 'gaz')).resolves.toEqual([]);
    expect(prisma.document.findMany).not.toHaveBeenCalled();
  });

  it('ranks title matches first, then by best page, with pages in document order', async () => {
    prisma.$queryRaw.mockResolvedValue([
      { documentId: 'd1', page: 4, excerpt: 'loyer\n révisé', rank: 0.2 },
      { documentId: 'd1', page: 2, excerpt: 'loyer  mensuel', rank: 0.1 },
      { documentId: 'd2', page: 1, excerpt: 'loyer impayé', rank: 0.9 },
      { documentId: 'd3', page: null, excerpt: null, rank: 0 },
    ]);
    prisma.document.findMany.mockResolvedValue([
      storedDoc('d1', 'Bail'),
      storedDoc('d2', 'Relance'),
      storedDoc('d3', 'Loyers 2026'),
    ]);

    const results = await service.search('u1', 'loyer');

    expect(results.map((r) => [r.id, r.pages])).toEqual([
      ['d3', []],
      ['d2', [{ page: 1, excerpt: 'loyer impayé' }]],
      [
        'd1',
        [
          { page: 2, excerpt: 'loyer mensuel' },
          { page: 4, excerpt: 'loyer révisé' },
        ],
      ],
    ]);
    expect(results[0]).not.toHaveProperty('storageKey');
  });

  it('loads only active Documents of the owner and drops the others', async () => {
    prisma.$queryRaw.mockResolvedValue([
      { documentId: 'd1', page: 1, excerpt: 'bail', rank: 0.5 },
      { documentId: 'gone', page: 1, excerpt: 'bail', rank: 0.4 },
    ]);
    prisma.document.findMany.mockResolvedValue([storedDoc('d1', 'Bail')]);

    const results = await service.search('u1', 'bail');

    expect(prisma.document.findMany).toHaveBeenCalledWith({
      where: { id: { in: ['d1', 'gone'] }, ownerId: 'u1', deletedAt: null },
    });
    expect(results.map((r) => r.id)).toEqual(['d1']);
  });
});

describe('toPrefixQuery', () => {
  it('keeps letters and digits only, as prefix terms', () => {
    expect(toPrefixQuery('Préavis : 3 mois')).toBe('Préavis:* & 3:* & mois:*');
    expect(toPrefixQuery("l'avis & !x | y:*")).toBe('l:* & avis:* & x:* & y:*');
    expect(toPrefixQuery('  ')).toBe('');
  });

  it('caps the number of words', () => {
    expect(toPrefixQuery('a b c d e f g h i j k l').split(' & ')).toHaveLength(
      10,
    );
  });
});
