import { loadSessionConfig } from './session-config';

describe('loadSessionConfig', () => {
  it('uses local defaults for Redis sessions', () => {
    expect(loadSessionConfig({})).toEqual({
      redisUrl: 'redis://localhost:6379',
      cookieName: 'ordo_session',
      ttlSeconds: 604800,
      demoTtlSeconds: 7200,
      secureCookie: false,
    });
  });

  it('reads overrides from the environment', () => {
    expect(
      loadSessionConfig({
        REDIS_URL: 'redis://cache:6379',
        SESSION_COOKIE_NAME: 'sid',
        SESSION_TTL_SECONDS: '3600',
        DEMO_SESSION_TTL_SECONDS: '1800',
        SESSION_COOKIE_SECURE: 'true',
      }),
    ).toEqual({
      redisUrl: 'redis://cache:6379',
      cookieName: 'sid',
      ttlSeconds: 3600,
      demoTtlSeconds: 1800,
      secureCookie: true,
    });
  });

  it('rejects a non-positive session TTL', () => {
    expect(() => loadSessionConfig({ SESSION_TTL_SECONDS: '0' })).toThrow(
      'SESSION_TTL_SECONDS must be a positive number',
    );
  });
});
