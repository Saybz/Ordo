import { AuthController } from './auth.controller';
import type { SessionConfig } from '../sessions/session-config';

describe('AuthController', () => {
  const config: SessionConfig = {
    redisUrl: 'redis://localhost:6379',
    cookieName: 'ordo_session',
    ttlSeconds: 604800,
    demoTtlSeconds: 7200,
    secureCookie: false,
  };

  const auth = {
    register: jest.fn(),
    login: jest.fn(),
    loginDemo: jest.fn(),
    logout: jest.fn(),
  };

  const controller = new AuthController(auth as never, config);

  const res = {
    cookie: jest.fn(),
    clearCookie: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('registers and sets the session cookie', async () => {
    auth.register.mockResolvedValue({
      user: {
        id: 'u1',
        email: 'ada@example.com',
        displayName: 'Ada',
        role: 'perso',
      },
      sessionId: 'sess-1',
      ttlSeconds: 604800,
    });

    const user = await controller.register(
      {
        email: 'ada@example.com',
        password: 'password1',
        displayName: 'Ada',
      },
      res as never,
    );

    expect(user).toEqual({
      id: 'u1',
      email: 'ada@example.com',
      displayName: 'Ada',
      role: 'perso',
    });
    expect(user).not.toHaveProperty('passwordHash');
    expect(res.cookie).toHaveBeenCalledWith('ordo_session', 'sess-1', {
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
      maxAge: 604800000,
      path: '/',
    });
  });

  it('logs in and sets the session cookie', async () => {
    auth.login.mockResolvedValue({
      user: {
        id: 'u1',
        email: 'ada@example.com',
        displayName: 'Ada',
        role: 'perso',
      },
      sessionId: 'sess-2',
      ttlSeconds: 604800,
    });

    await controller.login(
      { email: 'ada@example.com', password: 'password1' },
      res as never,
    );

    expect(res.cookie).toHaveBeenCalledWith(
      'ordo_session',
      'sess-2',
      expect.any(Object),
    );
  });

  it('logs out, destroys the session, and clears the cookie', async () => {
    auth.logout.mockResolvedValue(undefined);

    await controller.logout(
      { cookies: { ordo_session: 'sess-1' } } as never,
      res as never,
    );

    expect(auth.logout).toHaveBeenCalledWith('sess-1');
    expect(res.clearCookie).toHaveBeenCalledWith('ordo_session', {
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
      path: '/',
    });
  });

  it('returns the current user from the guard', () => {
    const user = {
      id: 'u1',
      email: 'ada@example.com',
      displayName: 'Ada',
      role: 'perso' as const,
    };
    expect(controller.me(user)).toEqual(user);
  });
});
