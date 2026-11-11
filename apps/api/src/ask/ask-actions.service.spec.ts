import { GoneException } from '@nestjs/common';
import { AskActionsService } from './ask-actions.service';

describe('AskActionsService', () => {
  const persoUser = {
    id: 'u1',
    email: 'ada@example.com',
    displayName: 'Ada',
    role: 'perso' as const,
  };
  const ask = { ask: jest.fn() };
  const store = { save: jest.fn(), take: jest.fn() };
  const search = { search: jest.fn() };
  const demarches = {
    create: jest.fn(),
    addDocument: jest.fn(),
    list: jest.fn(),
  };
  const prisma = {
    document: { findFirst: jest.fn() },
  };

  function service() {
    return new AskActionsService(
      ask as never,
      store as never,
      search as never,
      demarches as never,
      prisma as never,
    );
  }

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('delegates factual questions to AskService', async () => {
    ask.ask.mockResolvedValue({ answer: '3 mois', sources: [] });
    await expect(service().propose('u1', 'Quel préavis ?')).resolves.toEqual({
      kind: 'answer',
      answer: '3 mois',
      sources: [],
    });
    expect(ask.ask).toHaveBeenCalledWith('u1', 'Quel préavis ?', {
      documentId: undefined,
    });
  });

  it('scopes every answer to the open document when on a fiche', async () => {
    ask.ask.mockResolvedValue({
      answer: 'En agence X [1].',
      sources: [{ documentId: 'cv1', title: 'CV', page: 1, excerpt: '…' }],
    });
    await expect(
      service().propose('u1', 'dans quelle agence a-t-il travaillé ?', {
        documentId: 'cv1',
      }),
    ).resolves.toMatchObject({ kind: 'answer' });
    expect(ask.ask).toHaveBeenCalledWith(
      'u1',
      'dans quelle agence a-t-il travaillé ?',
      { documentId: 'cv1' },
    );
  });

  it('clarifies « ce document » without page context', async () => {
    await expect(
      service().propose('u1', 'quel est ce document'),
    ).resolves.toMatchObject({
      kind: 'clarify',
      message: expect.stringMatching(/Ouvrez un document/i) as string,
    });
    expect(ask.ask).not.toHaveBeenCalled();
  });

  it('clarifies comparer without page context for « ce document »', async () => {
    await expect(
      service().propose('u1', 'compare ce document avec un devis'),
    ).resolves.toMatchObject({
      kind: 'clarify',
      action: 'comparer',
    });
  });

  it('proposes a ready compare when one candidate matches', async () => {
    prisma.document.findFirst
      .mockResolvedValueOnce({ id: 'd1', title: 'Devis A', folderId: null })
      .mockResolvedValueOnce({ id: 'd1' }) // isComparable anchor
      .mockResolvedValueOnce({ id: 'd2' }); // isComparable target
    search.search.mockResolvedValue([{ id: 'd2', title: 'Devis B' }]);
    store.save.mockResolvedValue('tok-1');

    const result = await service().propose(
      'u1',
      'compare ce document avec devis cuisine',
      { documentId: 'd1' },
    );

    expect(result).toMatchObject({
      kind: 'action',
      status: 'ready',
      action: 'comparer',
      proposalId: 'tok-1',
    });
    expect(store.save).toHaveBeenCalledWith({
      userId: 'u1',
      action: 'comparer',
      anchorId: 'd1',
      targetId: 'd2',
    });
  });

  it('asks to pick when several candidates match', async () => {
    prisma.document.findFirst
      .mockResolvedValueOnce({ id: 'd1', title: 'Ancre', folderId: null })
      .mockResolvedValueOnce({ id: 'd1' })
      .mockResolvedValueOnce({ id: 'd2' })
      .mockResolvedValueOnce({ id: 'd3' });
    search.search.mockResolvedValue([
      { id: 'd2', title: 'B' },
      { id: 'd3', title: 'C' },
    ]);
    store.save.mockResolvedValue('tok-2');

    const result = await service().propose(
      'u1',
      'compare ce document avec devis',
      { documentId: 'd1' },
    );

    expect(result).toMatchObject({
      kind: 'action',
      status: 'needs_pick',
      candidates: [
        { documentId: 'd2', title: 'B' },
        { documentId: 'd3', title: 'C' },
      ],
    });
  });

  it('proposes creating a demarche with the current document', async () => {
    prisma.document.findFirst.mockResolvedValueOnce({
      id: 'd1',
      title: 'Avis',
      folderId: null,
    });
    store.save.mockResolvedValue('tok-d');

    const result = await service().propose(
      'u1',
      'Crée une démarche avec ce document',
      { documentId: 'd1' },
    );

    expect(result).toMatchObject({
      kind: 'action',
      action: 'creer_demarche',
      status: 'ready',
      demarcheName: 'Nouvelle démarche',
    });
  });

  it('confirms comparer by returning the comparison href', async () => {
    store.take.mockResolvedValue({
      userId: 'u1',
      action: 'comparer',
      anchorId: 'd1',
      targetId: 'd2',
    });
    prisma.document.findFirst
      .mockResolvedValueOnce({ id: 'd1' })
      .mockResolvedValueOnce({ id: 'd2' });

    await expect(
      service().confirm(persoUser, { proposalId: 'tok' }),
    ).resolves.toEqual({
      kind: 'done',
      action: 'comparer',
      href: '/documents/d1/comparer?avec=d2',
      message: 'Comparaison ouverte.',
    });
  });

  it('rejects an expired or foreign proposal', async () => {
    store.take.mockResolvedValue(null);
    await expect(
      service().confirm(persoUser, { proposalId: 'gone' }),
    ).rejects.toBeInstanceOf(GoneException);
  });

  it('creates a demarche on confirm', async () => {
    store.take.mockResolvedValue({
      userId: 'u1',
      action: 'creer_demarche',
      demarcheName: 'Impôts',
      documentIds: ['d1'],
    });
    demarches.create.mockResolvedValue({ id: 'm1', name: 'Impôts' });
    demarches.addDocument.mockResolvedValue({});

    await expect(
      service().confirm(persoUser, { proposalId: 'tok' }),
    ).resolves.toEqual({
      kind: 'done',
      action: 'creer_demarche',
      href: '/demarches/m1',
      message: 'Démarche « Impôts » créée.',
    });
    expect(demarches.addDocument).toHaveBeenCalledWith('u1', 'm1', {
      documentId: 'd1',
    });
  });

  it('proposes adding to a matched demarche', async () => {
    prisma.document.findFirst.mockResolvedValueOnce({
      id: 'd1',
      title: 'Bail',
      folderId: null,
    });
    demarches.list.mockResolvedValue([
      {
        id: 'm1',
        name: 'Location Lilas',
        dueOn: null,
        nextAction: null,
        state: 'en_cours',
        updatedAt: '2026-01-01T00:00:00.000Z',
        documentCount: 1,
      },
    ]);
    store.save.mockResolvedValue('tok-add');

    const result = await service().propose(
      'u1',
      'ajoute ce document à la démarche Location',
      { documentId: 'd1' },
    );

    expect(result).toMatchObject({
      kind: 'action',
      action: 'ajouter_a_demarche',
      status: 'ready',
      demarcheId: 'm1',
      proposalId: 'tok-add',
    });
  });

  it('asks to pick a demarche when several match', async () => {
    prisma.document.findFirst.mockResolvedValueOnce({
      id: 'd1',
      title: 'Bail',
      folderId: null,
    });
    demarches.list.mockResolvedValue([
      {
        id: 'm1',
        name: 'Location A',
        dueOn: null,
        nextAction: null,
        state: 'en_cours',
        updatedAt: '2026-01-01T00:00:00.000Z',
        documentCount: 0,
      },
      {
        id: 'm2',
        name: 'Location B',
        dueOn: null,
        nextAction: null,
        state: 'en_cours',
        updatedAt: '2026-01-01T00:00:00.000Z',
        documentCount: 0,
      },
    ]);
    store.save.mockResolvedValue('tok-pick');

    const result = await service().propose(
      'u1',
      'ajoute ce document à la démarche Location',
      { documentId: 'd1' },
    );

    expect(result).toMatchObject({
      kind: 'action',
      action: 'ajouter_a_demarche',
      status: 'needs_pick',
      demarcheCandidates: [
        { demarcheId: 'm1', name: 'Location A' },
        { demarcheId: 'm2', name: 'Location B' },
      ],
    });
  });

  it('confirms ajouter_a_demarche', async () => {
    store.take.mockResolvedValue({
      userId: 'u1',
      action: 'ajouter_a_demarche',
      demarcheId: 'm1',
      documentIds: ['d1'],
    });
    demarches.addDocument.mockResolvedValue({ id: 'm1', name: 'Location' });

    await expect(
      service().confirm(persoUser, { proposalId: 'tok' }),
    ).resolves.toEqual({
      kind: 'done',
      action: 'ajouter_a_demarche',
      href: '/demarches/m1',
      message: 'Document ajouté à « Location ».',
    });
    expect(demarches.addDocument).toHaveBeenCalledWith('u1', 'm1', {
      documentId: 'd1',
    });
  });
});
