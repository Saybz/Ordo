'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Info, TriangleAlert } from 'lucide-react';
import type { AlerteSummary } from '@ordo/shared-types';
import { documentPageHref } from '@/lib/document-preview';
import { returnPathFor, withReturnTo } from '@/lib/nav-return';

const EXIT_MS = 180;

type FindingCardProps = {
  alerte: AlerteSummary;
  documentTitle?: string;
  onDismiss: (id: string) => void | Promise<void>;
  /** Accueil : carte mise en avant + CTA « Ouvrir la page ». */
  featured?: boolean;
};

export function FindingCard({
  alerte,
  documentTitle,
  onDismiss,
  featured = false,
}: FindingCardProps) {
  const pathname = usePathname();
  const [leaving, setLeaving] = useState(false);
  const urgent = alerte.priority === 'urgente';
  const Icon = urgent ? TriangleAlert : Info;
  const href = withReturnTo(
    documentPageHref(alerte.documentId, alerte.page),
    returnPathFor(pathname),
  );

  async function handleDismiss() {
    if (leaving) return;
    setLeaving(true);
    await new Promise((r) => window.setTimeout(r, EXIT_MS));
    try {
      await Promise.resolve(onDismiss(alerte.id));
    } catch {
      setLeaving(false);
    }
  }

  return (
    <article
      className={`min-w-0 rounded-2xl border bg-[var(--background-elevated)] ${
        featured
          ? 'border-[var(--border-default)] p-5 shadow-[0_1px_0_rgba(26,25,23,0.04)]'
          : 'border-[var(--border-default)] p-4'
      } ${leaving ? 'ordo-list-item-out' : ''}`}
    >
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
          disabled={leaving}
          onClick={() => void handleDismiss()}
          className="shrink-0 text-xs text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] disabled:opacity-50"
        >
          Ignorer
        </button>
      </div>
      <p
        className={`mt-3 font-medium break-words text-[var(--text-primary)] ${
          featured ? 'text-base leading-snug' : 'text-sm'
        }`}
      >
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
      {featured ? (
        <Link
          href={href}
          className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-[var(--action-primary)] px-4 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)]"
        >
          Ouvrir la page
        </Link>
      ) : null}
    </article>
  );
}
