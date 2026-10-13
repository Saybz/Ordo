'use client';

import Link from 'next/link';
import { Info, TriangleAlert } from 'lucide-react';
import type { AlerteSummary } from '@ordo/shared-types';
import { documentPageHref } from '@/lib/document-preview';

type FindingCardProps = {
  alerte: AlerteSummary;
  documentTitle?: string;
  onDismiss: (id: string) => void;
};

export function FindingCard({
  alerte,
  documentTitle,
  onDismiss,
}: FindingCardProps) {
  const urgent = alerte.priority === 'urgente';
  const Icon = urgent ? TriangleAlert : Info;
  const href = documentPageHref(alerte.documentId, alerte.page);

  return (
    <article className="min-w-0 rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] p-4">
      <div className="flex items-center justify-between gap-3">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${
            urgent
              ? 'bg-[var(--status-error-subtle)] text-[var(--status-error)]'
              : 'bg-[var(--background-subtle)] text-[var(--text-secondary)]'
          }`}
        >
          <Icon aria-hidden className="h-3.5 w-3.5" strokeWidth={1.75} />
          {urgent ? 'Urgente' : 'À noter'}
        </span>
        <button
          type="button"
          onClick={() => onDismiss(alerte.id)}
          className="shrink-0 text-xs text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]"
        >
          Ignorer
        </button>
      </div>
      <p className="mt-3 text-sm font-medium break-words text-[var(--text-primary)]">
        {alerte.message}
      </p>
      <p className="mt-2 flex min-w-0 items-baseline gap-2 text-xs text-[var(--text-tertiary)]">
        <Link
          href={href}
          className="min-w-0 truncate text-sm text-[var(--text-secondary)] hover:text-[var(--text-brand)]"
        >
          {documentTitle ?? 'Document'}
        </Link>
        <span aria-hidden>·</span>
        <Link href={href} className="shrink-0 hover:text-[var(--text-brand)]">
          Page {alerte.page}
        </Link>
      </p>
    </article>
  );
}
