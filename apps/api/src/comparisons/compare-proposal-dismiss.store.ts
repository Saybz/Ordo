import { Inject, Injectable } from '@nestjs/common';
import type Redis from 'ioredis';
import { REDIS_CLIENT } from '../sessions/redis.constants';
import { pairKey } from './match-compare-proposals';

/** TTL du set d'écarts (rafraîchi à chaque dismiss). */
const TTL_SECONDS = 60 * 60 * 24 * 90;

/** Paires Comparer écartées par l'utilisateur (Redis SET). */
@Injectable()
export class CompareProposalDismissStore {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  async listDismissedKeys(ownerId: string): Promise<Set<string>> {
    const members = await this.redis.smembers(this.setKey(ownerId));
    return new Set(members);
  }

  async dismiss(ownerId: string, a: string, b: string): Promise<void> {
    const key = this.setKey(ownerId);
    await this.redis.sadd(key, pairKey(a, b));
    await this.redis.expire(key, TTL_SECONDS);
  }

  private setKey(ownerId: string): string {
    return `compare-dismiss:${ownerId}`;
  }
}
