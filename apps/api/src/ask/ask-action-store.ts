import { Inject, Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type Redis from 'ioredis';
import type { AskActionKind } from '@ordo/shared-types';
import { REDIS_CLIENT } from '../sessions/redis.constants';

const TTL_SECONDS = 5 * 60;
const KEY_PREFIX = 'ask-action:';

export type StoredAskProposal = {
  userId: string;
  action: AskActionKind;
  /** Comparer */
  anchorId?: string;
  targetId?: string;
  /** Démarche */
  demarcheName?: string;
  documentIds?: string[];
  /** `ajouter_a_demarche` : cible déjà connue. */
  demarcheId?: string;
};

@Injectable()
export class AskActionStore {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  async save(proposal: StoredAskProposal): Promise<string> {
    const id = randomBytes(24).toString('base64url');
    await this.redis.set(
      KEY_PREFIX + id,
      JSON.stringify(proposal),
      'EX',
      TTL_SECONDS,
    );
    return id;
  }

  /** Lit et efface (one-shot). */
  async take(proposalId: string): Promise<StoredAskProposal | null> {
    const key = KEY_PREFIX + proposalId;
    const raw = await this.redis.get(key);
    if (!raw) return null;
    await this.redis.del(key);
    try {
      return JSON.parse(raw) as StoredAskProposal;
    } catch {
      return null;
    }
  }
}
