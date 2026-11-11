import { DemarchesController } from './demarches.controller';

describe('DemarchesController', () => {
  const demarches = {
    create: jest.fn(),
    list: jest.fn(),
    get: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    addDocument: jest.fn(),
    removeDocument: jest.fn(),
    addStep: jest.fn(),
    updateStep: jest.fn(),
    removeStep: jest.fn(),
    reorderSteps: jest.fn(),
  };

  const controller = new DemarchesController(demarches as never);
  const user = {
    id: 'u1',
    email: 'ada@example.com',
    displayName: 'Ada',
    role: 'perso' as const,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates a Demarche for the current user', async () => {
    demarches.create.mockResolvedValue({
      id: 'm1',
      name: 'Impôts',
      dueOn: null,
      nextAction: null,
      state: 'en_cours',
    });

    await expect(
      controller.create(user, { name: 'Impôts' }),
    ).resolves.toMatchObject({ id: 'm1', name: 'Impôts' });
    expect(demarches.create).toHaveBeenCalledWith('u1', { name: 'Impôts' });
  });

  it('lists Demarches for the current user', async () => {
    demarches.list.mockResolvedValue([]);
    await controller.list(user);
    expect(demarches.list).toHaveBeenCalledWith('u1');
  });

  it('returns Demarche detail for the current user', async () => {
    demarches.get.mockResolvedValue({
      id: 'm1',
      name: 'Impôts',
      documents: [],
      alertes: [],
    });
    await controller.get(user, 'm1');
    expect(demarches.get).toHaveBeenCalledWith('u1', 'm1');
  });

  it('updates a Demarche for the current user', async () => {
    demarches.update.mockResolvedValue({
      id: 'm1',
      name: 'CAF',
      state: 'terminee',
    });
    await controller.update(user, 'm1', { state: 'terminee' });
    expect(demarches.update).toHaveBeenCalledWith('u1', 'm1', {
      state: 'terminee',
    });
  });

  it('deletes a Demarche for the current user', async () => {
    demarches.delete.mockResolvedValue(undefined);
    await controller.remove(user, 'm1');
    expect(demarches.delete).toHaveBeenCalledWith('u1', 'm1');
  });

  it('adds a Document to a Demarche', async () => {
    demarches.addDocument.mockResolvedValue({ id: 'm1', documents: [] });
    await controller.addDocument(user, 'm1', { documentId: 'd1' });
    expect(demarches.addDocument).toHaveBeenCalledWith('u1', 'm1', {
      documentId: 'd1',
    });
  });

  it('removes a Document from a Demarche', async () => {
    demarches.removeDocument.mockResolvedValue({ id: 'm1', documents: [] });
    await controller.removeDocument(user, 'm1', 'd1');
    expect(demarches.removeDocument).toHaveBeenCalledWith('u1', 'm1', 'd1');
  });

  it('adds a step to a Demarche', async () => {
    demarches.addStep.mockResolvedValue({ id: 'm1', steps: [] });
    await controller.addStep(user, 'm1', { label: 'Relancer' });
    expect(demarches.addStep).toHaveBeenCalledWith('u1', 'm1', {
      label: 'Relancer',
    });
  });
});
