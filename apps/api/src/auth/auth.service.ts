import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { toAuthUser, type AuthUser, type UserRole } from '@ordo/shared-types';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service';
import { SESSION_CONFIG, type SessionConfig } from '../sessions/session.tokens';
import { SessionsService } from '../sessions/sessions.service';
import {
  canRegisterWithInvite,
  demoUserEmail,
  maxPersoUsers,
} from './auth-config';
import type { LoginDto } from './dto/login.dto';
import type { RegisterDto } from './dto/register.dto';

export type AuthSessionResult = {
  user: AuthUser;
  sessionId: string;
  /** TTL cookie / Redis (défaut perso si omis). */
  ttlSeconds: number;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionsService,
    @Inject(SESSION_CONFIG) private readonly sessionConfig: SessionConfig,
  ) {}

  async register(dto: RegisterDto): Promise<AuthSessionResult> {
    if (!canRegisterWithInvite(dto.invite)) {
      throw new ForbiddenException('Registration is closed');
    }

    const max = maxPersoUsers();
    if (max !== null) {
      const persoCount = await this.prisma.user.count({
        where: { role: 'perso' },
      });
      if (persoCount >= max) {
        throw new ForbiddenException('Registration is full');
      }
    }

    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    const passwordHash = await argon2.hash(dto.password);
    const user = await this.prisma.user.create({
      data: {
        email,
        passwordHash,
        displayName: dto.displayName.trim(),
        role: 'perso',
      },
    });

    const ttlSeconds = this.sessionConfig.ttlSeconds;
    const sessionId = await this.sessions.create(user.id, ttlSeconds);
    return { user: this.publicUser(user), sessionId, ttlSeconds };
  }

  async login(dto: LoginDto): Promise<AuthSessionResult> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const valid = await argon2.verify(user.passwordHash, dto.password);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const ttlSeconds = this.sessionConfig.ttlSeconds;
    const sessionId = await this.sessions.create(user.id, ttlSeconds);
    return { user: this.publicUser(user), sessionId, ttlSeconds };
  }

  /**
   * Ouvre une session sur le compte démo seedé (ORDO_DEMO_EMAIL).
   * Pas de mot de passe : réservé à la vitrine publique. TTL court.
   */
  async loginDemo(): Promise<AuthSessionResult> {
    const email = demoUserEmail();
    if (!email) {
      throw new NotFoundException('Demo account is not configured');
    }

    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || user.role !== 'demo') {
      throw new NotFoundException('Demo account is not ready');
    }

    const ttlSeconds = this.sessionConfig.demoTtlSeconds;
    const sessionId = await this.sessions.create(user.id, ttlSeconds);
    return { user: this.publicUser(user), sessionId, ttlSeconds };
  }

  async logout(sessionId: string | undefined): Promise<void> {
    if (!sessionId) {
      return;
    }
    await this.sessions.destroy(sessionId);
  }

  async me(userId: string): Promise<AuthUser> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException();
    }
    return this.publicUser(user);
  }

  private publicUser(user: {
    id: string;
    email: string;
    displayName: string;
    role: UserRole;
  }): AuthUser {
    return toAuthUser({
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
    });
  }
}
