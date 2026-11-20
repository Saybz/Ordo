import {
  BadGatewayException,
  ConflictException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { DocumentNotice } from '@ordo/shared-types';
import type { ComparisonMaterial } from './comparison.model';
import { ComparisonsService } from './comparisons.service';

const bail: DocumentNotice = {
  type: 'Bail',
  summary: 'Bail entre Ada et Ben.',
  facts: [{ label: 'Loyer', value: '800 €', page: 2 }],
};

const avenant: DocumentNotice = {
  type: 'Avenant',
  summary: 'Le loyer passe à 850 €.',
  facts: [{ label: 'Loyer', value: '850 €', page: 1 }],
};

describe('ComparisonsService', () => {
  const prisma = {
    document: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    $queryRaw: jest.fn(),
  };
  const notices = {
    findForDocument: jest.fn(),
    replaceForDocument: jest.fn(),
  };
  const model = { compare: jest.fn() };

  function service(withModel = true) {
    return new ComparisonsService(
      prisma as never,
      notices as never,
      withModel ? model : null,
    );
  }

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.document.findFirst.mockImplementation(
      ({ where }: { where: { id: string } }) => {
        if (where.id === 'd1') {
          return Promise.resolve({
            id: 'd1',
            title: 'Bail',
            readingStatus: 'pret',
            mimeType: 'application/pdf',
          });
        }
        if (where.id === 'd2') {
          return Promise.resolve({
            id: 'd2',
            title: 'Avenant',
            readingStatus: 'pret',
            mimeType: 'application/pdf',
          });
        }
        return Promise.resolve(null);
      },
    );
    notices.findForDocument.mockImplementation((_owner: string, id: string) => {
      if (id === 'd1') return Promise.resolve(bail);
      if (id === 'd2') return Promise.resolve(avenant);
      return Promise.resolve(null);
    });
    prisma.$queryRaw.mockResolvedValue([
      { page: 2, text: 'loyer mensuel de 800 euros' },
    ]);
    model.compare.mockResolvedValue('écart | Loyer | 800 € | 2 | 850 € | 1');
  });

  it('returns cited gaps and sends only notices plus short excerpts', async () => {
    const result = await service().compare('u1', 'd1', ['d2']);

    expect(result).toEqual({
      documents: [
        { id: 'd1', title: 'Bail', type: 'Bail', mimeType: 'application/pdf' },
        {
          id: 'd2',
          title: 'Avenant',
          type: 'Avenant',
          mimeType: 'application/pdf',
        },
      ],
      lines: [
        {
          label: 'Loyer',
          sides: [
            { value: '800 €', page: 2 },
            { value: '850 €', page: 1 },
          ],
        },
      ],
    });

    const calls = model.compare.mock.calls as [ComparisonMaterial][];
    const material = calls[0]?.[0];
    if (!material) throw new Error('expected a model call');
    expect(material.documents[0]?.excerpts).toEqual([
      { page: 2, text: 'loyer mensuel de 800 euros' },
    ]);
    expect(material.documents[0]?.facts).toEqual([
      { label: 'Loyer', value: '800 €', page: 2 },
    ]);
    // Pages des faits + recherche : au moins une lecture par Document.
    expect(prisma.$queryRaw.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(JSON.stringify(material)).not.toContain('storageKey');
    expect(prisma.document.update).not.toHaveBeenCalled();
    expect(notices.replaceForDocument).not.toHaveBeenCalled();
  });

  it('returns an empty list when the model says aucune', async () => {
    model.compare.mockResolvedValue('aucune');
    await expect(service().compare('u1', 'd1', ['d2'])).resolves.toMatchObject({
      lines: [],
    });
  });

  it('returns an empty comparison when the model answer is unreadable', async () => {
    model.compare.mockResolvedValue('Voici une analyse.');
    prisma.$queryRaw.mockResolvedValue([]);
    await expect(service().compare('u1', 'd1', ['d2'])).resolves.toMatchObject({
      lines: [],
    });
  });

  it('keeps a cited page that exists in the Document text even outside excerpts', async () => {
    model.compare.mockResolvedValue('écart | Caution | 900 € | 9 | |');
    prisma.$queryRaw
      .mockResolvedValueOnce([{ page: 2, text: 'loyer mensuel de 800 euros' }])
      .mockResolvedValueOnce([]) // peer search
      .mockResolvedValueOnce([{ page: 9 }, { page: 2 }]) // textPages d1
      .mockResolvedValueOnce([{ page: 1, text: 'avenant' }])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ page: 1 }]); // textPages d2
    await expect(service().compare('u1', 'd1', ['d2'])).resolves.toMatchObject({
      lines: [
        {
          label: 'Caution',
          sides: [{ value: '900 €', page: 9 }, null],
        },
      ],
    });
  });

  it('refuses to compare a Document with itself', async () => {
    await expect(service().compare('u1', 'd1', ['d1'])).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(model.compare).not.toHaveBeenCalled();
  });

  it('refuses a Document that is not pret or has no Notice', async () => {
    prisma.document.findFirst.mockResolvedValueOnce({
      id: 'd1',
      title: 'Bail',
      readingStatus: 'illisible',
      mimeType: 'application/pdf',
    });
    await expect(service().compare('u1', 'd1', ['d2'])).rejects.toBeInstanceOf(
      ConflictException,
    );

    notices.findForDocument.mockResolvedValueOnce(null);
    await expect(service().compare('u1', 'd1', ['d2'])).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('hides a Document the user does not own', async () => {
    await expect(
      service().compare('u1', 'other', ['d2']),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(model.compare).not.toHaveBeenCalled();
  });

  it('fails when no model is configured', async () => {
    await expect(
      service(false).compare('u1', 'd1', ['d2']),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });
});
