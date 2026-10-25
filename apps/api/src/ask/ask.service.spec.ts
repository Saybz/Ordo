import { BadGatewayException, BadRequestException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { askHighlightMarks, type AskSource } from '@ordo/shared-types';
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

  it('reads long pages of the open document for content questions', async () => {
    prisma.$queryRaw.mockResolvedValueOnce([
      {
        documentId: 'cv1',
        title: 'CV',
        location: null,
        page: 1,
        excerpt:
          'PROFIL … EXPÉRIENCE Agence Web 2022-2024 développeur front-end',
      },
    ]);
    model.answer.mockResolvedValue('Agence Web [1].');

    const result = await service.ask('u1', 'dans quelle agence ?', {
      documentId: 'cv1',
    });

    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
    expect(result.answer).toBe('Agence Web [1].');
    expect(result.sources[0]?.documentId).toBe('cv1');
    expect(model.answer).toHaveBeenCalledWith(
      'dans quelle agence ?',
      expect.arrayContaining([
        expect.objectContaining({
          excerpt: expect.stringContaining('Agence Web') as string,
        }),
      ]),
    );
  });

  it('does not embed when a word already matches', async () => {
    const embeddings = {
      embedMissing: jest.fn(),
      embedQuery: jest.fn(),
    };
    const withEmbeddings = new AskService(
      prisma as never,
      model,
      embeddings as never,
    );
    prisma.$queryRaw.mockResolvedValue([
      {
        documentId: 'd1',
        title: 'Bail',
        location: null,
        page: 1,
        excerpt: 'préavis',
      },
    ]);
    model.answer.mockResolvedValue('Trois mois [1].');

    await withEmbeddings.ask('u1', 'préavis');

    expect(embeddings.embedMissing).not.toHaveBeenCalled();
    expect(embeddings.embedQuery).not.toHaveBeenCalled();
  });

  it('uses the nearest pages when no word matches', async () => {
    const embeddings = {
      embedMissing: jest.fn().mockResolvedValue(undefined),
      embedQuery: jest.fn().mockResolvedValue('[0.1,0.2]'),
    };
    const withEmbeddings = new AskService(
      prisma as never,
      model,
      embeddings as never,
    );
    const nearest: AskSource = {
      documentId: 'd1',
      title: 'Bail',
      location: 'Logement',
      page: 1,
      excerpt: 'Le locataire donne congé',
    };
    prisma.$queryRaw.mockResolvedValueOnce([]).mockResolvedValueOnce([nearest]);
    model.answer.mockResolvedValue('Le bail [1].');

    await expect(
      withEmbeddings.ask('u1', 'contrat de location'),
    ).resolves.toEqual({
      answer: 'Le bail [1].',
      sources: [nearest],
    });

    expect(embeddings.embedMissing).toHaveBeenCalledWith('u1');
    const sql = lastSql();
    expect(sql.sql).toContain('WITH RECURSIVE');
    expect(sql.sql).toContain('embedding <=>');
    expect(sql.sql).toContain('"deletedAt" IS NULL');
    expect(sql.values).toEqual(expect.arrayContaining(['u1', '[0.1,0.2]']));
    expect(sql.sql).not.toContain('contrat de location');
  });

  it('keeps the fixed sentence when embeddings fail', async () => {
    const embeddings = {
      embedMissing: jest.fn().mockResolvedValue(undefined),
      embedQuery: jest.fn().mockRejectedValue(new Error('down')),
    };
    const withEmbeddings = new AskService(
      prisma as never,
      model,
      embeddings as never,
    );
    prisma.$queryRaw.mockResolvedValue([]);

    await expect(withEmbeddings.ask('u1', 'gazoduc')).resolves.toEqual({
      answer: ASK_NOTHING_FOUND,
      sources: [],
    });
    expect(model.answer).not.toHaveBeenCalled();
  });

  it('sends only the owner excerpts to the model and returns those sources', async () => {
    const { start, end } = askHighlightMarks;
    const sources: AskSource[] = [
      {
        documentId: 'd1',
        title: 'Bail',
        location: 'Logement / Bail',
        page: 2,
        excerpt: `un ${start}préavis${end} de trois mois`,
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
    expect(model.answer).toHaveBeenCalledWith("préavis'; drop", [
      { ...sources[0], excerpt: 'un préavis de trois mois' },
    ]);
    expect(toAskTerms("préavis'; drop")).toBe('préavi:* | drop:*');
    expect(result).toEqual({
      answer: 'Le préavis est de trois mois [1].',
      sources,
    });
    expect(result.sources[0]).not.toHaveProperty('storageKey');
  });

  it('returns only the passages named on the Extraits line', async () => {
    const found: AskSource[] = [
      {
        documentId: 'tax',
        title: 'Avis',
        location: null,
        page: 1,
        excerpt: 'impôt',
      },
      {
        documentId: 'rx',
        title: 'Ordonnance',
        location: 'Santé',
        page: 1,
        excerpt: 'traitement',
      },
    ];
    prisma.$queryRaw.mockResolvedValue(found);
    model.answer.mockResolvedValue('L’ordonnance [2].\nExtraits : 2');

    await expect(service.ask('u1', 'médical')).resolves.toEqual({
      answer: 'L’ordonnance [1].',
      sources: [found[1]],
    });
  });

  it('keeps the passages without an answer when no model is configured', async () => {
    const unconfigured = new AskService(
      prisma as never,
      new UnavailableAnswerModel(),
    );
    const sources: AskSource[] = [
      {
        documentId: 'd1',
        title: 'Bail',
        location: null,
        page: 1,
        excerpt: 'loyer',
      },
    ];
    prisma.$queryRaw.mockResolvedValue(sources);

    await expect(unconfigured.ask('u1', 'loyer')).resolves.toEqual({
      answer: null,
      sources,
    });
  });

  it('keeps the passages without an answer when the model fails', async () => {
    const sources: AskSource[] = [
      {
        documentId: 'd1',
        title: 'Bail',
        location: null,
        page: 1,
        excerpt: 'loyer',
      },
    ];
    prisma.$queryRaw.mockResolvedValue(sources);
    model.answer.mockRejectedValue(new BadGatewayException());

    await expect(service.ask('u1', 'loyer')).resolves.toEqual({
      answer: null,
      sources,
    });
  });

  it('does not hide an unexpected error', async () => {
    prisma.$queryRaw.mockResolvedValue([
      {
        documentId: 'd1',
        title: 'Bail',
        location: null,
        page: 1,
        excerpt: 'loyer',
      },
    ]);
    model.answer.mockRejectedValue(new Error('boom'));

    await expect(service.ask('u1', 'loyer')).rejects.toThrow('boom');
  });
});

describe('toAskTerms', () => {
  it('drops question words and keeps the useful ones with OR', () => {
    expect(toAskTerms('quel est le préavis ?')).toBe('préavi:*');
    expect(toAskTerms('loyer et préavis')).toBe('loyer:* | préavi:*');
    expect(toAskTerms('est-ce que')).toBe('');
  });

  it('searches the singular prefix so a plural question finds the singular word', () => {
    expect(toAskTerms('mes loyers')).toBe('loyer:*');
    expect(toAskTerms('gaz')).toBe('gaz:*');
  });

  it('does not search every page that says document when the question is more specific', () => {
    expect(toAskTerms('documents médicaux')).toBe(
      'médicaux:* | maladie:* | sante:* | ordonnance:* | pharmacie:* | bilan:*',
    );
    expect(toAskTerms('mes documents')).toBe('document:*');
  });
});
