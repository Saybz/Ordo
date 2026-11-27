'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { DocumentSummary } from '@ordo/shared-types';
import { ARangerBadge } from '@/components/ui/a-ranger-badge';
import { MailBadge } from '@/components/ui/mail-badge';
import { NouveauBadge } from '@/components/ui/nouveau-badge';
import { StatusBadge } from '@/components/ui/status-badge';
import { returnPathFor, withReturnTo } from '@/lib/nav-return';

function formatRelative(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
  });
}

/** Ligne compacte — titre + pastilles. Padding horizontal géré ici pour un survol bord à bord. */
export function RecentRow({
  document,
  className = '',
}: {
  document: DocumentSummary;
  className?: string;
}) {
  const pathname = usePathname();
  const href = withReturnTo(
    `/documents/${document.id}`,
    returnPathFor(pathname),
  );
  return (
    <Link
      href={href}
      className={`-mx-2 flex items-center gap-3 rounded-xl px-2 py-2.5 text-sm hover:bg-[var(--background-subtle)] ${className}`.trim()}
    >
      <span className="min-w-0 flex-1 line-clamp-2 break-words font-medium text-[var(--text-primary)]">
        {document.title}
      </span>
      {document.openedAt == null ? <NouveauBadge /> : null}
      {document.aRanger ? <ARangerBadge /> : null}
      {document.source === 'gmail' ? <MailBadge /> : null}
      <StatusBadge status={document.readingStatus} />
      <span className="shrink-0 text-[var(--text-tertiary)]">
        {formatRelative(document.createdAt)}
      </span>
    </Link>
  );
}
