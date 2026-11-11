'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { GitCompareArrows } from 'lucide-react';
import type { ComparisonProposal } from '@ordo/shared-types';
import { OrdoMark } from '@/components/brand/ordo-mark';
import { ecarterComparisonProposal } from '@/lib/api/comparisons';
import { useToast } from '@/components/ui/toast-provider';
import { returnPathFor, withReturnTo } from '@/lib/nav-return';

type ComparisonProposalCardProps = {
  proposal: ComparisonProposal;
  onDismissed: () => void;
};

/** Carte « À comparer » : CTA direct + écarter (pas d’effet LLM). */
export function ComparisonProposalCard({
  proposal,
  onDismissed,
}: ComparisonProposalCardProps) {
  const pathname = usePathname();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const href = withReturnTo(proposal.href, returnPathFor(pathname));

  async function onEcarter() {
    if (busy) return;
    setBusy(true);
    try {
      await ecarterComparisonProposal({
        documentId: proposal.documentA.id,
        otherId: proposal.documentB.id,
      });
      onDismissed();
    } catch (err) {
      toast({
        message: err instanceof Error ? err.message : 'Impossible d’écarter',
      });
      setBusy(false);
    }
  }

  return (
    <section
      aria-label="Comparaison proposée"
      className="rounded-2xl border border-[var(--ai-border)]/40 bg-[var(--ai-subtle)] px-4 py-3.5"
    >
      <p className="mb-1.5 flex items-start gap-1.5 text-sm leading-snug text-[var(--text-primary)]">
        <OrdoMark
          size={14}
          className="mt-0.5 shrink-0 text-[var(--ai-default)]"
        />
        <span>{proposal.reason}</span>
      </p>
      <ul className="mt-2 space-y-1 text-xs text-[var(--text-secondary)]">
        <li className="truncate">
          <span className="text-[var(--text-tertiary)]">
            {proposal.type} ·{' '}
          </span>
          {proposal.documentA.title}
        </li>
        <li className="truncate">
          <span className="text-[var(--text-tertiary)]">
            {proposal.type} ·{' '}
          </span>
          {proposal.documentB.title}
        </li>
      </ul>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Link
          href={href}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--action-primary)] px-3 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)]"
        >
          <GitCompareArrows className="h-3.5 w-3.5" strokeWidth={1.75} />
          Comparer
        </Link>
        <button
          type="button"
          disabled={busy}
          onClick={() => void onEcarter()}
          className="inline-flex h-9 cursor-pointer items-center rounded-xl px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-elevated)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          Écarter
        </button>
      </div>
    </section>
  );
}
