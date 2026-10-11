import type { Prisma } from '@prisma/client';
import { EMBEDDING_DIMENSIONS } from './vector-literal';
import { PageEmbeddingsService } from './page-embeddings.service';
import type { PageEmbedder } from './page-embedder';

function vector(fill: number): number[] {
  return Array.from({ length: EMBEDDING_DIMENSIONS }, () => fill);
}

describe('PageEmbeddingsService', () => {
  const prisma = {
    $queryRaw: jest.fn(),
    $executeRaw: jest.fn(),
  };
  const embedder: { enabled: boolean; embed: jest.Mock } = {
    enabled: true,
    embed: jest.fn(),
  };
  const service = new PageEmbeddingsService(
    prisma as never,
    embedder as PageEmbedder,
  );

  function lastSql(method: '$queryRaw' | '$executeRaw'): Prisma.Sql {
    const calls = prisma[method].mock.calls as unknown as [Prisma.Sql][];
    return calls[calls.length - 1][0];
  }

  beforeEach(() => {
    jest.clearAllMocks();
    embedder.enabled = true;
    prisma.$executeRaw.mockResolvedValue(1);
  });

  it('does nothing when embeddings are disabled', async () => {
    embedder.enabled = false;

    await service.embedMissing('u1');
    await expect(service.embedQuery('bail')).resolves.toBeNull();

    expect(prisma.$queryRaw).not.toHaveBeenCalled();
    expect(embedder.embed).not.toHaveBeenCalled();
  });

  it('embeds missing pages of this owner and stores the vector', async () => {
    prisma.$queryRaw
      .mockResolvedValueOnce([
        {
          documentId: 'd1',
          page: 1,
          text: 'Préavis de trois mois',
          title: 'Bail',
        },
      ])
      .mockResolvedValueOnce([]);
    embedder.embed.mockResolvedValue([vector(0.25)]);

    await service.embedMissing('u1');

    const select = lastSql('$queryRaw');
    expect(select.values).toContain('u1');
    expect(select.sql).toContain('"deletedAt" IS NULL');
    expect(select.sql).toContain('embedding IS NULL');
    const update = prisma.$executeRaw.mock.calls[0][0] as Prisma.Sql;
    expect(update.sql).toContain('::vector');
    expect(update.values).toEqual(
      expect.arrayContaining(['d1', 1, `[${vector(0.25).join(',')}]`]),
    );
    expect(embedder.embed).toHaveBeenCalledWith([
      'search_document: Bail\n\nPréavis de trois mois',
    ]);
  });

  it('does not write a vector of the wrong size', async () => {
    prisma.$queryRaw.mockResolvedValue([
      { documentId: 'd1', page: 1, text: 'Bail', title: 'Bail' },
    ]);
    embedder.embed.mockResolvedValue([[0.1]]);

    await service.embedDocument('d1');

    expect(prisma.$executeRaw).not.toHaveBeenCalled();
    const select = lastSql('$queryRaw');
    expect(select.values).toContain('d1');
    expect(select.sql).not.toContain('u1');
  });

  it('returns a vector literal for the question', async () => {
    embedder.embed.mockResolvedValue([vector(0.5)]);

    await expect(service.embedQuery('où est le bail')).resolves.toBe(
      `[${vector(0.5).join(',')}]`,
    );
    expect(embedder.embed).toHaveBeenCalledWith([
      'search_query: où est le bail',
    ]);
  });
});
