import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { AuthUser } from '@ordo/shared-types';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { SESSION_CONFIG, type SessionConfig } from '../sessions/session.tokens';
import { SessionsService } from '../sessions/sessions.service';

export type RequestWithUser = Request & {
  user?: AuthUser;
  sessionId?: string;
};

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly sessions: SessionsService,
    private readonly prisma: PrismaService,
    @Inject(SESSION_CONFIG) private readonly config: SessionConfig,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<RequestWithUser>();
    const sessionId = req.cookies?.[this.config.cookieName] as
      string | undefined;

    if (!sessionId) {
      throw new UnauthorizedException();
    }

    const userId = await this.sessions.getUserId(sessionId);
    if (!userId) {
      throw new UnauthorizedException();
    }

    await this.sessions.touch(sessionId);

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException();
    }

    req.sessionId = sessionId;
    req.user = {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
    };
    return true;
  }
}
