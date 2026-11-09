import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  ComparisonProposal,
  ComparisonProposalsResponse,
} from '@ordo/shared-types';
import { PrismaService } from '../prisma/prisma.service';
import { CompareProposalDismissStore } from './compare-proposal-dismiss.store';
import {
  matchCompareProposals,
  reasonPhrase,
  type CompareCandidate,
} from './match-compare-proposals';

@Injectable()
export class CompareProposalsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly dismissals: CompareProposalDismissStore,
  ) {}

  /**
   * Propose des paires : chaque ancre = Notice récente ;
   * partenaire = même type + contexte / temporalité (ou même Démarche).
   */
  async list(
    ownerId: string,
    demarcheId?: string,
  ): Promise<ComparisonProposalsResponse> {
    let demarcheDocIds: Set<string> | undefined;
    if (demarcheId) {
      const demarche = await this.prisma.demarche.findFirst({
        where: { id: demarcheId, ownerId },
        select: { id: true },
      });
      if (!demarche) {
        throw new NotFoundException('Démarche introuvable');
      }
      const links = await this.prisma.demarcheDocument.findMany({
        where: { demarcheId },
        select: { documentId: true },
      });
      demarcheDocIds = new Set(links.map((l) => l.documentId));
      if (demarcheDocIds.size < 2) {
        return { proposals: [] };
      }
    }

    const rows = await this.prisma.document.findMany({
      where: {
        ownerId,
        deletedAt: null,
        readingStatus: 'pret',
        notice: { isNot: null },
        ...(demarcheDocIds ? { id: { in: [...demarcheDocIds] } } : {}),
      },
      select: {
        id: true,
        title: true,
        createdAt: true,
        notice: {
          select: {
            type: true,
            summary: true,
            updatedAt: true,
            facts: { select: { label: true, value: true } },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
      take: demarcheDocIds ? 80 : 120,
    });

    const candidates: CompareCandidate[] = [];
    for (const row of rows) {
      if (!row.notice) continue;
      candidates.push({
        id: row.id,
        title: row.title,
        type: row.notice.type,
        summary: row.notice.summary,
        facts: row.notice.facts,
        noticedAt: row.notice.updatedAt.getTime(),
        createdAt: row.createdAt.getTime(),
      });
    }

    const dismissed = await this.dismissals.listDismissedKeys(ownerId);
    const matches = matchCompareProposals(candidates, {
      demarcheIds: demarcheDocIds,
      dismissed,
    });

    const byId = new Map(candidates.map((c) => [c.id, c]));
    const proposals: ComparisonProposal[] = [];
    for (const match of matches) {
      const a = byId.get(match.newerId);
      const b = byId.get(match.olderId);
      if (!a || !b) continue;
      proposals.push({
        documentA: { id: a.id, title: a.title, type: a.type },
        documentB: { id: b.id, title: b.title, type: b.type },
        type: match.type,
        reason: reasonPhrase(match.type, match.reasonKind),
        href: `/documents/${a.id}/comparer?avec=${encodeURIComponent(b.id)}`,
      });
    }

    return { proposals };
  }

  async ecarter(
    ownerId: string,
    documentId: string,
    otherId: string,
  ): Promise<void> {
    if (documentId === otherId) return;
    const owned = await this.prisma.document.count({
      where: {
        ownerId,
        deletedAt: null,
        id: { in: [documentId, otherId] },
      },
    });
    if (owned !== 2) {
      throw new NotFoundException('Document introuvable');
    }
    await this.dismissals.dismiss(ownerId, documentId, otherId);
  }
}
