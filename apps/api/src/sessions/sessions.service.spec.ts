import { SessionsService } from './sessions.service';
import type { SessionConfig } from './session-config';

describe('SessionsService', () => {
  const config: SessionConfig = {
    redisUrl: 'redis://localhost:6379',
    cookieName: 'ordo_session',
    ttlSeconds: 604800,
    secureCookie: false,
  };

  function createService(redis: {
    set: jest.Mock;
    get: jest.Mock;
    expire: jest.Mock;
    del: jest.Mock;
  }) {
    return new SessionsService(redis as never, config);
  }

  it('creates a session with TTL and returns an opaque id', async () => {
    const redis = {
      set: jest.fn().mockResolvedValue('OK'),
      get: jest.fn(),
      expire: jest.fn(),
      del: jest.fn(),
    };
    const sessions = createService(redis);

    const sessionId = await sessions.create('user-1');

    expect(sessionId.length).toBeGreaterThan(20);
    expect(redis.set).toHaveBeenCalledWith(
      `session:${sessionId}`,
      'user-1',
      'EX',
      604800,
    );
  });

  it('reads, slides, and destroys a session', async () => {
    const redis = {
      set: jest.fn(),
      get: jest.fn().mockResolvedValue('user-1'),
      expire: jest.fn().mockResolvedValue(1),
      del: jest.fn().mockResolvedValue(1),
    };
    const sessions = createService(redis);

    await expect(sessions.getUserId('abc')).resolves.toBe('user-1');
    await expect(sessions.touch('abc')).resolves.toBe(true);
    await sessions.destroy('abc');

    expect(redis.get).toHaveBeenCalledWith('session:abc');
    expect(redis.expire).toHaveBeenCalledWith('session:abc', 604800);
    expect(redis.del).toHaveBeenCalledWith('session:abc');
  });
});
