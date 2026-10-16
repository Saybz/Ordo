import { ReadingAlertesService } from './reading-alertes.service';

describe('ReadingAlertesService', () => {
  const prisma = {
    document: { findFirst: jest.fn() },
  };
  const alertes = { replaceForDocument: jest.fn() };
  const model = { propose: jest.fn() };
  const service = new ReadingAlertesService(
    prisma as never,
    alertes as never,
    model,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.document.findFirst.mockResolvedValue({
      id: 'd1',
      ownerId: 'u1',
      title: 'Avis d’imposition',
      pages: [
        { page: 1, text: '  Reste à payer 320 euros avant le 15 avril.  ' },
        { page: 2, text: '   ' },
      ],
    });
  });

  it('replaces Alertes from the model lines and skips empty pages', async () => {
    model.propose.mockResolvedValue(
      '1 | urgente | Reste à payer 320 euros, date limite le 15 avril',
    );

    await service.raise('d1');

    expect(model.propose).toHaveBeenCalledWith('Avis d’imposition', [
      {
        page: 1,
        text: 'Reste à payer 320 euros avant le 15 avril.',
      },
    ]);
    expect(alertes.replaceForDocument).toHaveBeenCalledWith('u1', 'd1', [
      {
        page: 1,
        priority: 'urgente',
        dueOn: null,
        message: 'Reste à payer 320 euros, date limite le 15 avril',
      },
    ]);
  });

  it('leaves existing Alertes when the model fails or writes prose', async () => {
    model.propose.mockRejectedValueOnce(new Error('down'));
    await service.raise('d1');
    model.propose.mockResolvedValueOnce('Voici ce que je pense.');
    await service.raise('d1');
    expect(alertes.replaceForDocument).not.toHaveBeenCalled();
  });

  it('does nothing without a model', async () => {
    const disabled = new ReadingAlertesService(
      prisma as never,
      alertes as never,
      null,
    );
    await disabled.raise('d1');
    expect(prisma.document.findFirst).not.toHaveBeenCalled();
  });
});
