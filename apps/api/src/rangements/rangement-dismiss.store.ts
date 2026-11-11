import { Inject, Injectable } from '@nestjs/common';
import type Redis from 'ioredis';
import { REDIS_CLIENT } from '../sessions/redis.constants';
import { rangementDismissKey } from './match-rangement';

const TTL_SECONDS = 60 * 60 * 24 * 90;

/** Chemins / racines écartés pour un type de Notice (Redis SET). */
@Injectable()
export class RangementDismissStore {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  async listBlocked(ownerId: string): Promise<Set<string>> {
    const members = await this.redis.smembers(this.key(ownerId));
    return new Set(members);
  }

  /** Bloque le chemin exact et sa racine pour ce type. */
  async dismiss(
    ownerId: string,
    type: string,
    path: readonly string[],
  ): Promise<void> {
    if (path.length === 0) return;
    const key = this.key(ownerId);
    const members = [rangementDismissKey(type, path)];
    const root = path[0];
    if (path.length > 1 && root) {
      members.push(rangementDismissKey(type, [root]));
    }
    await this.redis.sadd(key, ...members);
    await this.redis.expire(key, TTL_SECONDS);
  }

  private key(ownerId: string): string {
    return `rangement-dismiss:${ownerId}`;
  }
}
