import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { timingSafeEqual } from 'node:crypto';
import type { CorbeilleConfig } from './corbeille-config';
import { CORBEILLE_CONFIG } from './corbeille.tokens';

export const PURGE_SECRET_HEADER = 'x-ordo-purge-secret';

@Injectable()
export class PurgeSecretGuard implements CanActivate {
  constructor(
    @Inject(CORBEILLE_CONFIG) private readonly config: CorbeilleConfig,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const provided = req.header(PURGE_SECRET_HEADER);
    if (!provided || !safeEqual(provided, this.config.purgeSecret)) {
      throw new UnauthorizedException('Invalid purge secret');
    }
    return true;
  }
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) {
    return false;
  }
  return timingSafeEqual(left, right);
}
