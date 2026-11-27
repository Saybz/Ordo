import { DocumentsController } from './documents.controller';

describe('DocumentsController', () => {
  const documents = {
    upload: jest.fn(),
    list: jest.fn(),
    listAVerifier: jest.fn(),
    listNonLus: jest.fn(),
    listSansNotice: jest.fn(),
    listAvecNotice: jest.fn(),
    markOpened: jest.fn(),
    get: jest.fn(),
    download: jest.fn(),
    update: jest.fn(),
    copy: jest.fn(),
    reread: jest.fn(),
    decrire: jest.fn(),
    redecrire: jest.fn(),
    ignorerFait: jest.fn(),
    rattraperNotices: jest.fn(),
    listARanger: jest.fn(),
    listSansRangement: jest.fn(),
    ranger: jest.fn(),
    ecarterRangement: jest.fn(),
    ecarterDoublon: jest.fn(),
    rattraperRangements: jest.fn(),
  };
  const documentSearch = { search: jest.fn() };
  const comparisons = { compare: jest.fn() };
  const demoLlmQuota = { consume: jest.fn().mockResolvedValue(undefined) };
  const demoLlmIp = { consume: jest.fn().mockResolvedValue(undefined) };
  const controller = new DocumentsController(
    documents as never,
    documentSearch as never,
    comparisons as never,
    demoLlmQuota as never,
    demoLlmIp as never,
  );
  const user = {
    id: 'u1',
    email: 'ada@example.com',
    displayName: 'Ada',
    role: 'perso' as const,
  };
  const req = { headers: {}, ip: '127.0.0.1' } as never;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('uploads for the current user', async () => {
    documents.upload.mockResolvedValue({ id: 'd1', title: 'Bail' });
    const file = {
      originalname: 'bail.pdf',
      mimetype: 'application/pdf',
      size: 3,
      buffer: Buffer.from('pdf'),
    };
    await controller.upload(user, file, 'Bail');
    expect(documents.upload).toHaveBeenCalledWith(
      'u1',
      file,
      'Bail',
      undefined,
    );

    await controller.upload(user, file, undefined, 'f1');
    expect(documents.upload).toHaveBeenCalledWith('u1', file, undefined, 'f1');
  });

  it('lists and gets Documents for the current user', async () => {
    documents.list.mockResolvedValue([]);
    documents.get.mockResolvedValue({ id: 'd1' });
    await controller.list(user);
    await controller.get(user, 'd1');
    expect(documents.list).toHaveBeenCalledWith('u1', undefined);
    expect(documents.get).toHaveBeenCalledWith('u1', 'd1');

    await controller.list(user, 'root');
    expect(documents.list).toHaveBeenCalledWith('u1', 'root');
  });

  it('lists À vérifier Documents for the current user', async () => {
    documents.listAVerifier.mockResolvedValue([]);
    await controller.listAVerifier(user);
    expect(documents.listAVerifier).toHaveBeenCalledWith('u1');
  });

  it('lists Non lus and marks a fiche opened for the current user', async () => {
    documents.listNonLus.mockResolvedValue([]);
    documents.markOpened.mockResolvedValue({
      id: 'd1',
      openedAt: '2026-10-11',
    });
    await controller.listNonLus(user);
    await controller.markOpened(user, 'd1');
    expect(documents.listNonLus).toHaveBeenCalledWith('u1');
    expect(documents.markOpened).toHaveBeenCalledWith('u1', 'd1');
  });

  it('searches the current user library', async () => {
    documentSearch.search.mockResolvedValue([]);
    await controller.search(user, { q: 'préavis' });
    expect(documentSearch.search).toHaveBeenCalledWith('u1', 'préavis');
  });

  it('rereads an Illisible Document for the current user', async () => {
    documents.reread.mockResolvedValue({
      id: 'd1',
      readingStatus: 'en_analyse',
    });
    await controller.reread(user, 'd1');
    expect(documents.reread).toHaveBeenCalledWith('u1', 'd1');
  });

  it('describes a prêt Document and catches up missing Notices', async () => {
    documents.listSansNotice.mockResolvedValue([{ id: 'd1' }]);
    documents.decrire.mockResolvedValue({ id: 'd1', notice: null });
    documents.rattraperNotices.mockResolvedValue({ started: 1 });

    await controller.listSansNotice(user);
    await controller.decrire(user, 'd1');
    await controller.rattraperNotices(user);

    expect(documents.listSansNotice).toHaveBeenCalledWith('u1');
    expect(documents.decrire).toHaveBeenCalledWith('u1', 'd1');
    expect(documents.rattraperNotices).toHaveBeenCalledWith('u1');
  });

  it('lists prêt Documents that already have a Notice', async () => {
    documents.listAvecNotice.mockResolvedValue([{ id: 'd1' }]);
    await controller.listAvecNotice(user);
    expect(documents.listAvecNotice).toHaveBeenCalledWith('u1');
  });

  it('compares two Documents for the current user', async () => {
    comparisons.compare.mockResolvedValue({ documents: [], lines: [] });
    await controller.compare(user, 'd1', { documentIds: ['d2'] }, req);
    expect(demoLlmIp.consume).toHaveBeenCalled();
    expect(comparisons.compare).toHaveBeenCalledWith(
      'u1',
      'd1',
      ['d2'],
      undefined,
    );
  });

  it('replaces an existing Notice for the current user', async () => {
    documents.redecrire.mockResolvedValue({ id: 'd1' });
    await controller.redecrire(user, 'd1');
    expect(documents.redecrire).toHaveBeenCalledWith('u1', 'd1');
  });

  it('ignores one fact for the current user', async () => {
    documents.ignorerFait.mockResolvedValue({ id: 'd1', notice: null });
    await controller.ignorerFait(user, 'd1', 'f1');
    expect(documents.ignorerFait).toHaveBeenCalledWith('u1', 'd1', 'f1');
  });

  it('lists, accepts and dismisses a proposed Rangement for the current user', async () => {
    documents.listARanger.mockResolvedValue([{ id: 'd1' }]);
    documents.listSansRangement.mockResolvedValue([{ id: 'd3' }]);
    documents.ranger.mockResolvedValue({ id: 'd1', rangement: null });
    documents.ecarterRangement.mockResolvedValue({ id: 'd2', rangement: null });
    documents.rattraperRangements.mockResolvedValue({ started: 1 });

    await controller.listARanger(user);
    await controller.listSansRangement(user);
    await controller.ranger(user, 'd1');
    await controller.ecarterRangement(user, 'd2');
    await controller.rattraperRangements(user);

    expect(documents.listARanger).toHaveBeenCalledWith('u1');
    expect(documents.listSansRangement).toHaveBeenCalledWith('u1');
    expect(documents.ranger).toHaveBeenCalledWith('u1', 'd1');
    expect(documents.ecarterRangement).toHaveBeenCalledWith('u1', 'd2');
    expect(documents.rattraperRangements).toHaveBeenCalledWith('u1');
  });

  it('dismisses a possible doublon for the current user', async () => {
    documents.ecarterDoublon.mockResolvedValue({
      id: 'd1',
      possibleDoublon: null,
    });
    await controller.ecarterDoublon(user, 'd1');
    expect(documents.ecarterDoublon).toHaveBeenCalledWith('u1', 'd1');
  });

  it('updates favori for the current user', async () => {
    documents.update.mockResolvedValue({ id: 'd1', favori: true });
    await controller.update(user, 'd1', { favori: true });
    expect(documents.update).toHaveBeenCalledWith('u1', 'd1', {
      favori: true,
    });

    await controller.update(user, 'd1', { folderId: null });
    expect(documents.update).toHaveBeenCalledWith('u1', 'd1', {
      folderId: null,
    });
  });

  it('copies a Document for the current user', async () => {
    documents.copy.mockResolvedValue({ id: 'd2' });
    await controller.copy(user, 'd1', { folderId: 'f1' });
    expect(documents.copy).toHaveBeenCalledWith('u1', 'd1', { folderId: 'f1' });
  });

  it('issues a session-gated file path for the current user', async () => {
    documents.download.mockResolvedValue({
      url: 'documents/d1/fichier',
      expiresAt: '2026-10-09T10:01:00.000Z',
    });
    await controller.download(user, 'd1');
    expect(documents.download).toHaveBeenCalledWith('u1', 'd1');
  });
});
