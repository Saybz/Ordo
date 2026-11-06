import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { AuthService } from './auth.service';

jest.mock('argon2', () => ({
  hash: jest.fn(),
  verify: jest.fn(),
}));

describe('AuthService', () => {
  const prisma = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  };
  const sessions = {
    create: jest.fn(),
    destroy: jest.fn(),
  };
  const sessionConfig = {
    redisUrl: 'redis://localhost:6379',
    cookieName: 'ordo_session',
    ttlSeconds: 604800,
    demoTtlSeconds: 7200,
    secureCookie: false,
  };

  const service = new AuthService(
    prisma as never,
    sessions as never,
    sessionConfig,
  );
  const prevRegister = process.env.AUTH_OPEN_REGISTER;
  const prevDemo = process.env.ORDO_DEMO_EMAIL;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.AUTH_OPEN_REGISTER = 'true';
    process.env.ORDO_DEMO_EMAIL = 'demo@ordo.test';
  });

  afterAll(() => {
    if (prevRegister === undefined) delete process.env.AUTH_OPEN_REGISTER;
    else process.env.AUTH_OPEN_REGISTER = prevRegister;
    if (prevDemo === undefined) delete process.env.ORDO_DEMO_EMAIL;
    else process.env.ORDO_DEMO_EMAIL = prevDemo;
  });

  it('registers a user, hashes the password, and opens a session', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    (argon2.hash as jest.Mock).mockResolvedValue('hash-1');
    prisma.user.create.mockResolvedValue({
      id: 'u1',
      email: 'ada@example.com',
      displayName: 'Ada',
      passwordHash: 'hash-1',
      role: 'perso',
    });
    sessions.create.mockResolvedValue('sess-1');

    const result = await service.register({
      email: 'Ada@example.com',
      password: 'password1',
      displayName: ' Ada ',
    });

    expect(argon2.hash).toHaveBeenCalledWith('password1');
    expect(prisma.user.create).toHaveBeenCalledWith({
      data: {
        email: 'ada@example.com',
        passwordHash: 'hash-1',
        displayName: 'Ada',
        role: 'perso',
      },
    });
    expect(sessions.create).toHaveBeenCalledWith('u1', 604800);
    expect(result).toEqual({
      user: {
        id: 'u1',
        email: 'ada@example.com',
        displayName: 'Ada',
        role: 'perso',
      },
      sessionId: 'sess-1',
      ttlSeconds: 604800,
    });
    expect(result.user).not.toHaveProperty('passwordHash');
  });

  it('rejects register when AUTH_OPEN_REGISTER is not true', async () => {
    process.env.AUTH_OPEN_REGISTER = 'false';
    await expect(
      service.register({
        email: 'ada@example.com',
        password: 'password1',
        displayName: 'Ada',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects duplicate email on register', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'u1' });

    await expect(
      service.register({
        email: 'ada@example.com',
        password: 'password1',
        displayName: 'Ada',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects invalid login credentials', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      email: 'ada@example.com',
      displayName: 'Ada',
      passwordHash: 'hash-1',
      role: 'perso',
    });
    (argon2.verify as jest.Mock).mockResolvedValue(false);

    await expect(
      service.login({ email: 'ada@example.com', password: 'wrongpass' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(sessions.create).not.toHaveBeenCalled();
  });

  it('logs in and returns a public user plus session', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      email: 'ada@example.com',
      displayName: 'Ada',
      passwordHash: 'hash-1',
      role: 'perso',
    });
    (argon2.verify as jest.Mock).mockResolvedValue(true);
    sessions.create.mockResolvedValue('sess-2');

    const result = await service.login({
      email: 'ada@example.com',
      password: 'password1',
    });

    expect(result.sessionId).toBe('sess-2');
    expect(result.user).toEqual({
      id: 'u1',
      email: 'ada@example.com',
      displayName: 'Ada',
      role: 'perso',
    });
  });

  it('opens a demo session for the seeded demo user', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'demo1',
      email: 'demo@ordo.test',
      displayName: 'Camille (démo)',
      passwordHash: 'x',
      role: 'demo',
    });
    sessions.create.mockResolvedValue('sess-demo');

    const result = await service.loginDemo();
    expect(sessions.create).toHaveBeenCalledWith('demo1', 7200);
    expect(result.sessionId).toBe('sess-demo');
    expect(result.ttlSeconds).toBe(7200);
    expect(result.user.role).toBe('demo');
  });

  it('rejects demo login when the account is missing', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(service.loginDemo()).rejects.toBeInstanceOf(NotFoundException);
  });

  it('me never exposes passwordHash', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      email: 'ada@example.com',
      displayName: 'Ada',
      passwordHash: 'secret',
      role: 'perso',
    });

    const user = await service.me('u1');
    expect(user).toEqual({
      id: 'u1',
      email: 'ada@example.com',
      displayName: 'Ada',
      role: 'perso',
    });
    expect(user).not.toHaveProperty('passwordHash');
  });

  it('rejects me when the user is missing', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(service.me('missing')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects login when the email is unknown', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(
      service.login({ email: 'missing@example.com', password: 'password1' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('destroys the session on logout when a cookie exists', async () => {
    await service.logout('sess-1');
    expect(sessions.destroy).toHaveBeenCalledWith('sess-1');
    await service.logout(undefined);
    expect(sessions.destroy).toHaveBeenCalledTimes(1);
  });
});
