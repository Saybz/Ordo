import { ReadingNoticesService } from './reading-notices.service';

describe('ReadingNoticesService', () => {
  const prisma = {
    document: { findFirst: jest.fn(), update: jest.fn() },
  };
  const notices = { replaceForDocument: jest.fn(), clear: jest.fn() };
  const doublons = {
    evaluateAfterNotice: jest.fn().mockResolvedValue(undefined),
  };
  const model = { propose: jest.fn() };
  const service = new ReadingNoticesService(
    prisma as never,
    notices as never,
    doublons as never,
    model,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.document.findFirst.mockResolvedValue({
      id: 'd1',
      ownerId: 'u1',
      title: 'scan-hash.pdf',
      originalFilename: 'scan-hash.pdf',
      pages: [
        { page: 1, text: '  Lettre d’accompagnement.  ' },
        { page: 2, text: 'Reste à payer 40 euros. EDF.' },
      ],
    });
    prisma.document.update.mockResolvedValue({});
  });

  it('stores a Notice from the model and skips empty pages', async () => {
    model.propose.mockResolvedValue(
      'type | Facture\nfait | 2 | Reste à payer | 40 euros',
    );

    await service.raise('d1');

    expect(model.propose).toHaveBeenCalledWith('scan-hash.pdf', [
      { page: 1, text: 'Lettre d’accompagnement.' },
      { page: 2, text: 'Reste à payer 40 euros. EDF.' },
    ]);
    expect(notices.replaceForDocument).toHaveBeenCalledWith('u1', 'd1', {
      type: 'Facture',
      summary: null,
      facts: [{ label: 'Reste à payer', value: '40 euros', page: 2 }],
    });
    expect(prisma.document.update).not.toHaveBeenCalled();
    expect(doublons.evaluateAfterNotice).toHaveBeenCalledWith('u1', 'd1');
  });

  it('renames when the title still looks like the import and a titre is proposed', async () => {
    model.propose.mockResolvedValue(
      [
        'type | Facture',
        'titre | Facture EDF mars 2025',
        'résumé | Facture EDF pour mars 2025.',
      ].join('\n'),
    );

    await service.raise('d1');

    expect(prisma.document.update).toHaveBeenCalledWith({
      where: { id: 'd1' },
      data: { title: 'Facture EDF mars 2025' },
    });
  });

  it('does not rename when the user already chose a human title', async () => {
    prisma.document.findFirst.mockResolvedValue({
      id: 'd1',
      ownerId: 'u1',
      title: 'Ma facture perso',
      originalFilename: 'scan-hash.pdf',
      pages: [{ page: 1, text: 'EDF facture.' }],
    });
    model.propose.mockResolvedValue(
      [
        'type | Facture',
        'titre | Facture EDF',
        'résumé | Une facture EDF.',
      ].join('\n'),
    );

    await service.raise('d1');

    expect(notices.replaceForDocument).toHaveBeenCalled();
    expect(prisma.document.update).not.toHaveBeenCalled();
  });

  it('leaves the previous Notice when the model fails or is unreadable', async () => {
    model.propose.mockRejectedValue(new Error('down'));
    await service.raise('d1');
    expect(notices.replaceForDocument).not.toHaveBeenCalled();
    expect(doublons.evaluateAfterNotice).not.toHaveBeenCalled();

    model.propose.mockResolvedValue('je ne sais pas');
    await service.raise('d1');
    expect(notices.replaceForDocument).not.toHaveBeenCalled();
  });

  it('describes two documents at a time and skips a duplicate', async () => {
    const queued = new ReadingNoticesService(
      prisma as never,
      notices as never,
      doublons as never,
      model,
    );
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    model.propose.mockImplementation(() => gate.then(() => 'aucune'));

    queued.schedule('a');
    queued.schedule('b');
    queued.schedule('a');
    queued.schedule('c');
    await Promise.resolve();

    expect(prisma.document.findFirst).toHaveBeenCalledTimes(2);
    release();
    await gate;
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(prisma.document.findFirst).toHaveBeenCalledTimes(3);
  });

  it('does nothing when no model is configured', async () => {
    const disabled = new ReadingNoticesService(
      prisma as never,
      notices as never,
      doublons as never,
      null,
    );
    await disabled.raise('d1');
    expect(prisma.document.findFirst).not.toHaveBeenCalled();
  });
});
