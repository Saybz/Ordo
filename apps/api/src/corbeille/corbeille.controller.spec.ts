import { CorbeilleController } from './corbeille.controller';

describe('CorbeilleController', () => {
  const user = {
    id: 'u1',
    email: 'u1@example.com',
    displayName: 'U1',
    role: 'perso' as const,
  };
  const corbeille = {
    list: jest.fn().mockResolvedValue([]),
    restore: jest.fn().mockResolvedValue({ id: 'd1' }),
  };
  const purge = {
    purgeExpired: jest.fn().mockResolvedValue({ purged: 2, failed: 0 }),
    emptyForOwner: jest.fn().mockResolvedValue({ purged: 3, failed: 0 }),
  };
  const controller = new CorbeilleController(
    corbeille as never,
    purge as never,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('delegates list and restore with the session user', async () => {
    await controller.list(user);
    await controller.restore(user, 'd1');

    expect(corbeille.list).toHaveBeenCalledWith('u1');
    expect(corbeille.restore).toHaveBeenCalledWith('u1', 'd1');
  });

  it('delegates empty to purge for the session user', async () => {
    await expect(controller.empty(user)).resolves.toEqual({
      purged: 3,
      failed: 0,
    });
    expect(purge.emptyForOwner).toHaveBeenCalledWith('u1');
  });

  it('delegates purge to the service', async () => {
    await expect(controller.runPurge()).resolves.toEqual({
      purged: 2,
      failed: 0,
    });
    expect(purge.purgeExpired).toHaveBeenCalledTimes(1);
  });
});
