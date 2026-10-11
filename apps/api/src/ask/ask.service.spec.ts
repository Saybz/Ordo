import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { AskSource } from '@ordo/shared-types';
import { UnavailableAnswerModel } from './answer-model';
import { ASK_NOTHING_FOUND, AskService, toAskTerms } from './ask.service';

describe('AskService', () => {
  const prisma = { $queryRaw: jest.fn() };
  const model = { answer: jest.fn() };
  const service = new AskService(prisma as never, model);

  function lastSql(): Prisma.Sql {
    const calls = prisma.$queryRaw.mock.calls as unknown as [Prisma.Sql][];
    return calls[calls.length - 1][0];
  }

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects a question without any word', async () => {
    await expect(service.ask('u1', ' ?? ')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
    expect(model.answer).not.toHaveBeenCalled();
  });

  it('answers without the model when no page matches', async () => {
    prisma.$queryRaw.mockResolvedValue([]);

    await expect(service.ask('u1', 'gaz')).resolves.toEqual({
      answer: ASK_NOTHING_FOUND,
      sources: [],
    });
    expect(model.answer).not.toHaveBeenCalled();
  });

  it('sends only the owner excerpts to the model and returns those sources', async () => {
    const sources: AskSource[] = [
      {
        documentId: 'd1',
        title: 'Bail',
        page: 2,
        excerpt: 'un préavis de trois mois',
      },
    ];
    prisma.$queryRaw.mockResolvedValue(sources);
    model.answer.mockResolvedValue('Le préavis est de trois mois [1].');

    const result = await service.ask('u1', "  préavis'; drop  ");

    const sql = lastSql();
    expect(sql.values).toEqual(
      expect.arrayContaining(['u1', "préavis'; drop"]),
    );
    expect(sql.sql).not.toContain('préavis');
    expect(sql.sql).toContain('"deletedAt" IS NULL');
    expect(model.answer).toHaveBeenCalledWith("préavis'; drop", sources);
    expect(toAskTerms("préavis'; drop")).toBe('préavis:* | drop:*');
    expect(result).toEqual({
      answer: 'Le préavis est de trois mois [1].',
      sources,
    });
    expect(result.sources[0]).not.toHaveProperty('storageKey');
  });

  it('returns 503 when a passage exists but no model is configured', async () => {
    const unconfigured = new AskService(
      prisma as never,
      new UnavailableAnswerModel(),
    );
    prisma.$queryRaw.mockResolvedValue([
      { documentId: 'd1', title: 'Bail', page: 1, excerpt: 'loyer' },
    ]);

    await expect(unconfigured.ask('u1', 'loyer')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});

describe('toAskTerms', () => {
  it('drops question words and keeps the useful ones with OR', () => {
    expect(toAskTerms('quel est le préavis ?')).toBe('préavis:*');
    expect(toAskTerms('loyer et préavis')).toBe('loyer:* | préavis:*');
    expect(toAskTerms('est-ce que')).toBe('');
  });
});
