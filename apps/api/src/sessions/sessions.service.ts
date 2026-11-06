import { Inject, Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type Redis from 'ioredis';
import { REDIS_CLIENT } from './redis.constants';
import { SESSION_CONFIG, type SessionConfig } from './session.tokens';

type SessionPayload = { u: string; t: number };

@Injectable()
export class SessionsService {
  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    @Inject(SESSION_CONFIG) private readonly config: SessionConfig,
  ) {}

  async create(
    userId: string,
    ttlSeconds: number = this.config.ttlSeconds,
  ): Promise<string> {
    const sessionId = randomBytes(32).toString('base64url');
    const payload: SessionPayload = { u: userId, t: ttlSeconds };
    await this.redis.set(
      this.key(sessionId),
      JSON.stringify(payload),
      'EX',
      ttlSeconds,
    );
    return sessionId;
  }

  async getUserId(sessionId: string): Promise<string | null> {
    const payload = await this.read(sessionId);
    return payload?.u ?? null;
  }

  async touch(sessionId: string): Promise<boolean> {
    const payload = await this.read(sessionId);
    if (!payload) return false;
    const result = await this.redis.expire(this.key(sessionId), payload.t);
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
        const raw = await this.redis.get(key);
        const payload = parsePayload(raw, this.config.ttlSeconds);
        if (payload?.u === userId) {
          await this.redis.del(key);
        }
      }
    } while (cursor !== '0');
  }

  private async read(sessionId: string): Promise<SessionPayload | null> {
    const raw = await this.redis.get(this.key(sessionId));
    return parsePayload(raw, this.config.ttlSeconds);
  }

  private key(sessionId: string): string {
    return `session:${sessionId}`;
  }
}

/** Accepte l’ancien format (userId brut) et le JSON `{ u, t }`. */
function parsePayload(
  raw: string | null,
  fallbackTtl: number,
): SessionPayload | null {
  if (!raw) return null;
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as { u?: unknown; t?: unknown };
      if (typeof parsed.u === 'string' && typeof parsed.t === 'number') {
        return { u: parsed.u, t: parsed.t };
      }
    } catch {
      /* legacy fallback below */
    }
  }
  return { u: raw, t: fallbackTtl };
}
