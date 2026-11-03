import { FoldersController } from './folders.controller';

describe('FoldersController', () => {
  const folders = {
    create: jest.fn(),
    list: jest.fn(),
    get: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const controller = new FoldersController(folders as never);
  const user = {
    id: 'u1',
    email: 'ada@example.com',
    displayName: 'Ada',
    role: 'perso' as const,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates a Folder for the current user', async () => {
    folders.create.mockResolvedValue({
      id: 'f1',
      name: 'Bail',
      parentId: null,
    });

    await expect(controller.create(user, { name: 'Bail' })).resolves.toEqual({
      id: 'f1',
      name: 'Bail',
      parentId: null,
    });
    expect(folders.create).toHaveBeenCalledWith('u1', { name: 'Bail' });
  });

  it('lists Folders for the current user', async () => {
    folders.list.mockResolvedValue([]);
    await controller.list(user);
    expect(folders.list).toHaveBeenCalledWith('u1');
  });

  it('returns Folder detail for the current user', async () => {
    folders.get.mockResolvedValue({
      id: 'f1',
      name: 'Bail',
      parentId: null,
      children: [],
      documents: [],
    });
    await controller.get(user, 'f1');
    expect(folders.get).toHaveBeenCalledWith('u1', 'f1');
  });

  it('updates a Folder for the current user', async () => {
    folders.update.mockResolvedValue({
      id: 'f1',
      name: 'New',
      parentId: null,
    });
    await controller.update(user, 'f1', { name: 'New' });
    expect(folders.update).toHaveBeenCalledWith('u1', 'f1', { name: 'New' });
  });

  it('deletes a Folder for the current user', async () => {
    folders.delete.mockResolvedValue(undefined);
    await controller.remove(user, 'f1');
    expect(folders.delete).toHaveBeenCalledWith('u1', 'f1');
  });
});
