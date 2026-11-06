import { UnauthorizedException } from '@nestjs/common';
import { SessionGuard } from './session.guard';

describe('SessionGuard', () => {
  const sessions = {
    getUserId: jest.fn(),
    touch: jest.fn(),
  };
  const prisma = {
    user: {
      findUnique: jest.fn(),
    },
  };
  const config = {
    redisUrl: 'redis://localhost:6379',
    cookieName: 'ordo_session',
    ttlSeconds: 604800,
    demoTtlSeconds: 7200,
    secureCookie: false,
  };

  const guard = new SessionGuard(sessions as never, prisma as never, config);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  function contextWithCookies(cookies: Record<string, string>) {
    const req = { cookies, user: undefined, sessionId: undefined };
    return {
      switchToHttp: () => ({
        getRequest: () => req,
      }),
      req,
    };
  }

  it('rejects missing session cookie', async () => {
    const ctx = contextWithCookies({});
    await expect(guard.canActivate(ctx as never)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('loads the session owner and slides the TTL', async () => {
    sessions.getUserId.mockResolvedValue('u1');
    sessions.touch.mockResolvedValue(true);
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      email: 'ada@example.com',
      displayName: 'Ada',
      passwordHash: 'secret',
      role: 'perso',
    });

    const ctx = contextWithCookies({ ordo_session: 'sess-1' });
    await expect(guard.canActivate(ctx as never)).resolves.toBe(true);
    expect(sessions.touch).toHaveBeenCalledWith('sess-1');
    expect(ctx.req.user).toEqual({
      id: 'u1',
      email: 'ada@example.com',
      displayName: 'Ada',
      role: 'perso',
    });
    expect(ctx.req.user).not.toHaveProperty('passwordHash');
  });

  it('rejects an unknown session id', async () => {
    sessions.getUserId.mockResolvedValue(null);
    const ctx = contextWithCookies({ ordo_session: 'missing' });
    await expect(guard.canActivate(ctx as never)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects a session whose user no longer exists', async () => {
    sessions.getUserId.mockResolvedValue('u1');
    sessions.touch.mockResolvedValue(true);
    prisma.user.findUnique.mockResolvedValue(null);
    const ctx = contextWithCookies({ ordo_session: 'sess-1' });
    await expect(guard.canActivate(ctx as never)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
