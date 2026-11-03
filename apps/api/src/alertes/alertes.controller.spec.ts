import { AlertesController } from './alertes.controller';

describe('AlertesController', () => {
  const alertes = {
    create: jest.fn(),
    listOpen: jest.fn(),
    dismiss: jest.fn(),
  };
  const controller = new AlertesController(alertes as never);
  const user = {
    id: 'u1',
    email: 'ada@example.com',
    displayName: 'Ada',
    role: 'perso' as const,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates and lists open Alertes for the current user', async () => {
    alertes.create.mockResolvedValue({ id: 'a1' });
    alertes.listOpen.mockResolvedValue([]);
    await controller.create(user, {
      documentId: 'd1',
      page: 1,
      message: 'x',
    });
    await controller.listOpen(user);
    expect(alertes.create).toHaveBeenCalledWith('u1', {
      documentId: 'd1',
      page: 1,
      message: 'x',
    });
    expect(alertes.listOpen).toHaveBeenCalledWith('u1');
  });

  it('dismisses an Alerte for the current user', async () => {
    alertes.dismiss.mockResolvedValue({ id: 'a1', dismissedAt: 't' });
    await controller.dismiss(user, 'a1');
    expect(alertes.dismiss).toHaveBeenCalledWith('u1', 'a1');
  });
});
