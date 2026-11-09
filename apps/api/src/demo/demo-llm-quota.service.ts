import { Inject, Injectable } from '@nestjs/common';
import type { AuthUser } from '@ordo/shared-types';
import type Redis from 'ioredis';
import { REDIS_CLIENT } from '../sessions/redis.constants';
import { secondsUntilUtcMidnight, throwDemoLlmLimit } from './demo-llm-limit';

const DEFAULT_DAILY_LIMIT = 40;

/**
 * Plafond journalier Ask / Comparer pour le compte démo partagé (Redis).
 * Les comptes perso ne sont pas limités ici.
 */
@Injectable()
export class DemoLlmQuotaService {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  async consume(user: AuthUser): Promise<void> {
    if (user.role !== 'demo') return;

    const limit = dailyLimit();
    const day = new Date().toISOString().slice(0, 10);
    const key = `demo-llm:${user.id}:${day}`;
    const count = await this.redis.incr(key);
    if (count === 1) {
      await this.redis.expire(key, 60 * 60 * 26);
    }
    if (count > limit) {
      throwDemoLlmLimit({
        code: 'demo_llm_daily',
        message:
          'Quota démo atteint pour aujourd’hui. Réessayez demain, ou ouvrez un compte perso.',
        retryAfterSeconds: secondsUntilUtcMidnight(),
      });
    }
  }
}

function dailyLimit(): number {
  const raw = process.env.DEMO_LLM_DAILY_LIMIT;
  if (!raw) return DEFAULT_DAILY_LIMIT;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_DAILY_LIMIT;
  return Math.floor(n);
}
