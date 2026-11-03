import { Inject, Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type Redis from 'ioredis';
import { REDIS_CLIENT } from './redis.constants';
import { SESSION_CONFIG, type SessionConfig } from './session.tokens';

@Injectable()
export class SessionsService {
  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    @Inject(SESSION_CONFIG) private readonly config: SessionConfig,
  ) {}

  async create(userId: string): Promise<string> {
    const sessionId = randomBytes(32).toString('base64url');
    await this.redis.set(
      this.key(sessionId),
      userId,
      'EX',
      this.config.ttlSeconds,
    );
    return sessionId;
  }

  async getUserId(sessionId: string): Promise<string | null> {
    return this.redis.get(this.key(sessionId));
  }

  async touch(sessionId: string): Promise<boolean> {
    const result = await this.redis.expire(
      this.key(sessionId),
      this.config.ttlSeconds,
    );
    return result === 1;
  }

  async destroy(sessionId: string): Promise<void> {
    await this.redis.del(this.key(sessionId));
  }

  /** Révoque toutes les sessions d’un User (reset démo). */
  async destroyAllForUser(userId: string): Promise<void> {
    let cursor = '0';
    do {
      const [next, keys] = await this.redis.scan(
        cursor,
        'MATCH',
        'session:*',
        'COUNT',
        100,
      );
      cursor = next;
      for (const key of keys) {
        const value = await this.redis.get(key);
        if (value === userId) {
          await this.redis.del(key);
        }
      }
    } while (cursor !== '0');
  }

  private key(sessionId: string): string {
    return `session:${sessionId}`;
  }
}
