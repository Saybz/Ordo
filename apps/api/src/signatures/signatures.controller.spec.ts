import { SignaturesController } from './signatures.controller';

describe('SignaturesController', () => {
  const user = {
    id: 'u1',
    email: 'u1@example.com',
    displayName: 'U1',
    role: 'perso' as const,
  };
  const signatures = {
    list: jest.fn().mockResolvedValue([]),
    create: jest.fn().mockResolvedValue({ id: 's1' }),
    update: jest.fn().mockResolvedValue({ id: 's1', label: 'x' }),
    remove: jest.fn().mockResolvedValue(undefined),
    download: jest.fn().mockResolvedValue({ url: 'u', expiresAt: 't' }),
  };
  const controller = new SignaturesController(signatures as never);

  beforeEach(() => jest.clearAllMocks());

  it('delegates list/create/update/remove/download', async () => {
    await controller.list(user);
    await controller.create(user, undefined, 'Main');
    await controller.update(user, 's1', { label: 'Main' });
    await controller.remove(user, 's1');
    await controller.download(user, 's1');

    expect(signatures.list).toHaveBeenCalledWith('u1');
    expect(signatures.create).toHaveBeenCalledWith('u1', undefined, 'Main');
    expect(signatures.update).toHaveBeenCalledWith('u1', 's1', {
      label: 'Main',
    });
    expect(signatures.remove).toHaveBeenCalledWith('u1', 's1');
    expect(signatures.download).toHaveBeenCalledWith('u1', 's1');
  });
});
