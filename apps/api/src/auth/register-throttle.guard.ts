import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import type Redis from 'ioredis';
import { clientIp } from '../http/client-ip';
import { REDIS_CLIENT } from '../sessions/redis.constants';

const WINDOW_SECONDS = 60;
const MAX_ATTEMPTS = 10;

/** Limite les POST /auth/register par IP (Redis). */
@Injectable()
export class RegisterThrottleGuard implements CanActivate {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    const ip = clientIp(req);
    const key = `register:${ip}`;
    const count = await this.redis.incr(key);
    if (count === 1) {
      await this.redis.expire(key, WINDOW_SECONDS);
    }
    if (count > MAX_ATTEMPTS) {
      throw new HttpException(
        'Trop de tentatives. Réessayez dans une minute.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return true;
  }
}
