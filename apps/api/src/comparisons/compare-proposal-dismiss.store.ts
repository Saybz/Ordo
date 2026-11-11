import { Inject, Injectable } from '@nestjs/common';
import type Redis from 'ioredis';
import { REDIS_CLIENT } from '../sessions/redis.constants';
import { pairKey } from './match-compare-proposals';

/** Paires écartées : longtemps. */
const PAIR_TTL_SECONDS = 60 * 60 * 24 * 90;
/** Ancre écartée : plus court — un vrai nouveau papier pourra à nouveau ancrer. */
export const ANCHOR_TTL_SECONDS = 60 * 60 * 24 * 14;

export type CompareDismissals = {
  pairs: Set<string>;
  anchors: Set<string>;
};

/**
 * Écarts Comparer : paires (SET ~90 j) + ancres (clé dédiée ~14 j).
 * Sans l’ancre, le matching reproposerait le même Document avec un autre partenaire.
 */
@Injectable()
export class CompareProposalDismissStore {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  async listDismissals(ownerId: string): Promise<CompareDismissals> {
    const pairs = new Set<string>();
    const anchors = new Set<string>();

    const legacy = await this.redis.smembers(this.legacySetKey(ownerId));
    for (const member of legacy) {
      if (member.startsWith('anchor:')) {
        anchors.add(member.slice('anchor:'.length));
      } else {
        pairs.add(member);
      }
    }

    const pairMembers = await this.redis.smembers(this.pairsKey(ownerId));
    for (const member of pairMembers) pairs.add(member);

    const anchorPrefix = this.anchorKeyPrefix(ownerId);
    let cursor = '0';
    do {
      const [next, keys] = await this.redis.scan(
        cursor,
        'MATCH',
        `${anchorPrefix}*`,
        'COUNT',
        64,
      );
      cursor = next;
      for (const key of keys) {
        anchors.add(key.slice(anchorPrefix.length));
      }
    } while (cursor !== '0');

    return { pairs, anchors };
  }

  /**
   * @param a Ancre de la carte (documentA).
   * @param b Partenaire écarté avec a.
   */
  async dismiss(ownerId: string, a: string, b: string): Promise<void> {
    const pairsKey = this.pairsKey(ownerId);
    await this.redis.sadd(pairsKey, pairKey(a, b));
    await this.redis.expire(pairsKey, PAIR_TTL_SECONDS);
    await this.redis.set(
      this.anchorKey(ownerId, a),
      '1',
      'EX',
      ANCHOR_TTL_SECONDS,
    );
  }

  /** @deprecated utiliser listDismissals */
  async listDismissedKeys(ownerId: string): Promise<Set<string>> {
    const { pairs, anchors } = await this.listDismissals(ownerId);
    const out = new Set(pairs);
    for (const id of anchors) out.add(`anchor:${id}`);
    return out;
  }

  private pairsKey(ownerId: string): string {
    return `compare-dismiss-pairs:${ownerId}`;
  }

  private legacySetKey(ownerId: string): string {
    return `compare-dismiss:${ownerId}`;
  }

  private anchorKeyPrefix(ownerId: string): string {
    return `compare-dismiss-anchor:${ownerId}:`;
  }

  private anchorKey(ownerId: string, documentId: string): string {
    return `${this.anchorKeyPrefix(ownerId)}${documentId}`;
  }
}
