import { ReadingNoticesService } from './reading-notices.service';

describe('ReadingNoticesService', () => {
  const prisma = {
    document: { findFirst: jest.fn() },
  };
  const notices = { replaceForDocument: jest.fn(), clear: jest.fn() };
  const model = { propose: jest.fn() };
  const service = new ReadingNoticesService(
    prisma as never,
    notices as never,
    model,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.document.findFirst.mockResolvedValue({
      id: 'd1',
      ownerId: 'u1',
      title: 'Facture électricité',
      pages: [
        { page: 1, text: '  Lettre d’accompagnement.  ' },
        { page: 2, text: 'Reste à payer 40 euros. EDF.' },
      ],
    });
  });

  it('stores a Notice from the model and skips empty pages', async () => {
    model.propose.mockResolvedValue(
      'type | Facture\nfait | 2 | Reste à payer | 40 euros',
    );

    await service.raise('d1');

    expect(model.propose).toHaveBeenCalledWith('Facture électricité', [
      { page: 1, text: 'Lettre d’accompagnement.' },
      { page: 2, text: 'Reste à payer 40 euros. EDF.' },
    ]);
    expect(notices.replaceForDocument).toHaveBeenCalledWith('u1', 'd1', {
      type: 'Facture',
      summary: null,
      facts: [{ label: 'Reste à payer', value: '40 euros', page: 2 }],
    });
  });

  it('leaves the previous Notice when the model fails or is unreadable', async () => {
    model.propose.mockRejectedValue(new Error('down'));
    await service.raise('d1');
    expect(notices.replaceForDocument).not.toHaveBeenCalled();

    model.propose.mockResolvedValue('je ne sais pas');
    await service.raise('d1');
    expect(notices.replaceForDocument).not.toHaveBeenCalled();
  });

  it('describes two documents at a time and skips a duplicate', async () => {
    const queued = new ReadingNoticesService(
      prisma as never,
      notices as never,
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
      null,
    );
    await disabled.raise('d1');
    expect(prisma.document.findFirst).not.toHaveBeenCalled();
  });
});
