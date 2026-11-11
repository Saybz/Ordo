import { AskActionStore } from './ask-action-store';

describe('AskActionStore', () => {
  const redis = {
    set: jest.fn(),
    get: jest.fn(),
    del: jest.fn(),
  };
  const store = new AskActionStore(redis as never);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('saves a proposal under a random id with TTL', async () => {
    redis.set.mockResolvedValue('OK');

    const id = await store.save({
      userId: 'u1',
      action: 'creer_demarche',
      demarcheName: 'Impôts',
      documentIds: ['d1'],
    });

    expect(id).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(redis.set).toHaveBeenCalledWith(
      `ask-action:${id}`,
      expect.stringContaining('"creer_demarche"'),
      'EX',
      5 * 60,
    );
  });

  it('takes a proposal once then clears the key', async () => {
    redis.get.mockResolvedValue(
      JSON.stringify({
        userId: 'u1',
        action: 'ajouter_a_demarche',
        demarcheId: 'm1',
        documentIds: ['d1'],
      }),
    );
    redis.del.mockResolvedValue(1);

    await expect(store.take('tok')).resolves.toEqual({
      userId: 'u1',
      action: 'ajouter_a_demarche',
      demarcheId: 'm1',
      documentIds: ['d1'],
    });
    expect(redis.del).toHaveBeenCalledWith('ask-action:tok');
  });

  it('returns null when missing or invalid JSON', async () => {
    redis.get.mockResolvedValueOnce(null);
    await expect(store.take('gone')).resolves.toBeNull();
    expect(redis.del).not.toHaveBeenCalled();

    redis.get.mockResolvedValueOnce('{not-json');
    redis.del.mockResolvedValueOnce(1);
    await expect(store.take('bad')).resolves.toBeNull();
  });
});
