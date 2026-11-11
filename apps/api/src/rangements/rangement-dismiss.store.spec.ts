import { RangementDismissStore } from './rangement-dismiss.store';
import { rangementDismissKey } from './match-rangement';

describe('RangementDismissStore', () => {
  const redis = {
    smembers: jest.fn(),
    sadd: jest.fn(),
    expire: jest.fn(),
  };
  const store = new RangementDismissStore(redis as never);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('lists blocked keys for the owner', async () => {
    redis.smembers.mockResolvedValue([
      rangementDismissKey('Avis', ['Impôts']),
    ]);

    await expect(store.listBlocked('u1')).resolves.toEqual(
      new Set([rangementDismissKey('Avis', ['Impôts'])]),
    );
    expect(redis.smembers).toHaveBeenCalledWith('rangement-dismiss:u1');
  });

  it('stores the path and its root, then sets a TTL', async () => {
    await store.dismiss('u1', 'Avis', ['Impôts', '2025']);

    expect(redis.sadd).toHaveBeenCalledWith(
      'rangement-dismiss:u1',
      rangementDismissKey('Avis', ['Impôts', '2025']),
      rangementDismissKey('Avis', ['Impôts']),
    );
    expect(redis.expire).toHaveBeenCalledWith(
      'rangement-dismiss:u1',
      60 * 60 * 24 * 90,
    );
  });

  it('does nothing for an empty path', async () => {
    await store.dismiss('u1', 'Avis', []);
    expect(redis.sadd).not.toHaveBeenCalled();
  });

  it('stores only the root when the path has one level', async () => {
    await store.dismiss('u1', 'Bail', ['Logement']);

    expect(redis.sadd).toHaveBeenCalledWith(
      'rangement-dismiss:u1',
      rangementDismissKey('Bail', ['Logement']),
    );
  });
});
