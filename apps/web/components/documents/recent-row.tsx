import Link from 'next/link';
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

/** Ligne compacte accueil — titre + pastilles, sans icône fichier (icône sur le titre de bloc). */
export function RecentRow({ document }: { document: DocumentSummary }) {
  return (
    <Link
      href={`/documents/${document.id}`}
      className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2 text-sm hover:bg-[var(--background-subtle)]"
    >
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
