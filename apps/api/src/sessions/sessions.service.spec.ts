import { SessionsService } from './sessions.service';
import type { SessionConfig } from './session-config';

describe('SessionsService', () => {
  const config: SessionConfig = {
    redisUrl: 'redis://localhost:6379',
    cookieName: 'ordo_session',
    ttlSeconds: 604800,
    demoTtlSeconds: 7200,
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

  it('creates a session with TTL payload and returns an opaque id', async () => {
    const redis = {
      set: jest.fn().mockResolvedValue('OK'),
      get: jest.fn(),
      expire: jest.fn(),
      del: jest.fn(),
    };
    const sessions = createService(redis);

    const sessionId = await sessions.create('user-1', 7200);

    expect(sessionId.length).toBeGreaterThan(20);
    expect(redis.set).toHaveBeenCalledWith(
      `session:${sessionId}`,
      JSON.stringify({ u: 'user-1', t: 7200 }),
      'EX',
      7200,
    );
  });

  it('reads, slides with stored TTL, and destroys a session', async () => {
    const redis = {
      set: jest.fn(),
      get: jest
        .fn()
        .mockResolvedValue(JSON.stringify({ u: 'user-1', t: 7200 })),
      expire: jest.fn().mockResolvedValue(1),
      del: jest.fn().mockResolvedValue(1),
    };
    const sessions = createService(redis);

    await expect(sessions.getUserId('abc')).resolves.toBe('user-1');
    await expect(sessions.touch('abc')).resolves.toBe(true);
    await sessions.destroy('abc');

    expect(redis.get).toHaveBeenCalledWith('session:abc');
    expect(redis.expire).toHaveBeenCalledWith('session:abc', 7200);
    expect(redis.del).toHaveBeenCalledWith('session:abc');
  });

  it('accepts legacy plain userId payloads', async () => {
    const redis = {
      set: jest.fn(),
      get: jest.fn().mockResolvedValue('user-legacy'),
      expire: jest.fn().mockResolvedValue(1),
      del: jest.fn(),
    };
    const sessions = createService(redis);
    await expect(sessions.getUserId('old')).resolves.toBe('user-legacy');
    await sessions.touch('old');
    expect(redis.expire).toHaveBeenCalledWith('session:old', 604800);
  });
});
