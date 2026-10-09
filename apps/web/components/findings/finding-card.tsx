'use client';

import Link from 'next/link';
import { TriangleAlert } from 'lucide-react';
import type { AlerteSummary } from '@ordo/shared-types';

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
  return (
    <article className="rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] p-4">
      <div className="flex items-start gap-3">
        <TriangleAlert
          aria-hidden
          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-error)]"
          strokeWidth={1.75}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-medium text-[var(--status-warning)]">
              {alerte.message}
            </p>
            <button
              type="button"
              onClick={() => onDismiss(alerte.id)}
              className="shrink-0 text-xs text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]"
            >
              Ignorer
            </button>
          </div>
          <Link
            href={`/documents/${alerte.documentId}`}
            className="mt-1 block truncate text-sm text-[var(--text-primary)] hover:text-[var(--text-brand)]"
          >
            {documentTitle ?? 'Document'}
          </Link>
          <p className="mt-3 text-right text-xs text-[var(--text-tertiary)]">
            Source : page {alerte.page}
          </p>
        </div>
      </div>
    </article>
  );
}
