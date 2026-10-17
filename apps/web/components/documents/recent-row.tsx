import Link from 'next/link';
import { File as FileIcon } from 'lucide-react';
import type { DocumentSummary } from '@ordo/shared-types';
import { ARangerBadge } from '@/components/ui/a-ranger-badge';
import { MailBadge } from '@/components/ui/mail-badge';
import { NouveauBadge } from '@/components/ui/nouveau-badge';
import { StatusBadge } from '@/components/ui/status-badge';

function formatRelative(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
  });
}

/** Ligne compacte accueil — icône File seule, sans pastille menthe (réservée à Mes documents). */
export function RecentRow({ document }: { document: DocumentSummary }) {
  return (
    <Link
      href={`/documents/${document.id}`}
      className="flex items-center gap-3 py-2 text-sm hover:opacity-80"
    >
      <FileIcon
        aria-hidden
        className="h-4 w-4 shrink-0 text-[var(--icon-brand)]"
        strokeWidth={1.75}
      />
      <span className="min-w-0 flex-1 truncate font-medium text-[var(--text-primary)]">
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
