import { CorbeilleController } from './corbeille.controller';

describe('CorbeilleController', () => {
  it('delegates purge to the service', async () => {
    const purge = {
      purgeExpired: jest.fn().mockResolvedValue({ purged: 2, failed: 0 }),
    };
    const controller = new CorbeilleController(purge as never);

    await expect(controller.runPurge()).resolves.toEqual({
      purged: 2,
      failed: 0,
    });
    expect(purge.purgeExpired).toHaveBeenCalledTimes(1);
  });
});
