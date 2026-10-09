import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { toAuthUser, type AuthUser } from '@ordo/shared-types';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service';
import { SessionsService } from '../sessions/sessions.service';
import type { LoginDto } from './dto/login.dto';
import type { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionsService,
  ) {}

  async register(
    dto: RegisterDto,
  ): Promise<{ user: AuthUser; sessionId: string }> {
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
      },
    });

    const sessionId = await this.sessions.create(user.id);
    return { user: this.publicUser(user), sessionId };
  }

  async login(dto: LoginDto): Promise<{ user: AuthUser; sessionId: string }> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const valid = await argon2.verify(user.passwordHash, dto.password);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const sessionId = await this.sessions.create(user.id);
    return { user: this.publicUser(user), sessionId };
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
  }): AuthUser {
    return toAuthUser({
      id: user.id,
      email: user.email,
      displayName: user.displayName,
    });
  }
}
