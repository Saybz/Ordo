import { Inject, Injectable } from '@nestjs/common';
import type { AuthUser } from '@ordo/shared-types';
import type Redis from 'ioredis';
import { REDIS_CLIENT } from '../sessions/redis.constants';
import { throwDemoLlmLimit } from './demo-llm-limit';

const DEFAULT_LIMIT = 8;
const DEFAULT_WINDOW_SECONDS = 60;

/**
 * Rafale Ask / Comparer par IP pour le compte démo (Redis).
 * Complète le plafond journalier : un script ne brûle pas le quota en une minute.
 * Les comptes perso ne sont pas limités ici.
 */
@Injectable()
export class DemoLlmIpThrottleService {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  async consume(user: AuthUser, ip: string): Promise<void> {
    if (user.role !== 'demo') return;

    const limit = ipLimit();
    const windowSeconds = ipWindowSeconds();
    const key = `demo-llm-ip:${ip || 'unknown'}`;
    const count = await this.redis.incr(key);
    if (count === 1) {
      await this.redis.expire(key, windowSeconds);
    }
    if (count > limit) {
      const ttl = await this.redis.ttl(key);
      throwDemoLlmLimit({
        code: 'demo_llm_ip',
        message:
          'Trop de demandes démo depuis cette adresse. Réessayez dans une minute.',
        retryAfterSeconds: ttl > 0 ? ttl : windowSeconds,
      });
    }
  }
}

function ipLimit(): number {
  return positiveInt(process.env.DEMO_LLM_IP_LIMIT, DEFAULT_LIMIT);
}

function ipWindowSeconds(): number {
  return positiveInt(
    process.env.DEMO_LLM_IP_WINDOW_SECONDS,
    DEFAULT_WINDOW_SECONDS,
  );
}

function positiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.floor(n);
}
