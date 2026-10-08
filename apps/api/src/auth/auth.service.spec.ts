import { ConflictException, UnauthorizedException } from '@nestjs/common';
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

  const service = new AuthService(prisma as never, sessions as never);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('registers a user, hashes the password, and opens a session', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    (argon2.hash as jest.Mock).mockResolvedValue('hash-1');
    prisma.user.create.mockResolvedValue({
      id: 'u1',
      email: 'ada@example.com',
      displayName: 'Ada',
      passwordHash: 'hash-1',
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
      },
    });
    expect(result).toEqual({
      user: {
        id: 'u1',
        email: 'ada@example.com',
        displayName: 'Ada',
      },
      sessionId: 'sess-1',
    });
    expect(result.user).not.toHaveProperty('passwordHash');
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
    });
  });

  it('me never exposes passwordHash', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      email: 'ada@example.com',
      displayName: 'Ada',
      passwordHash: 'secret',
    });

    const user = await service.me('u1');
    expect(user).toEqual({
      id: 'u1',
      email: 'ada@example.com',
      displayName: 'Ada',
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
