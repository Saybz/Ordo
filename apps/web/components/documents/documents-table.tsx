import type { ReactNode } from 'react';
import Link from 'next/link';
import { File as FileIcon, Folder } from 'lucide-react';
import type { DocumentSummary, FolderSummary } from '@ordo/shared-types';
import { StatusBadge } from '@/components/ui/status-badge';

function formatBytes(n: number): string {
  if (n < 1024) return `${n} o`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} Ko`;
  return `${(n / (1024 * 1024)).toFixed(1)} Mo`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

const iconPastilleClass =
  'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg';

type LibraryRowShellProps = {
  href: string;
  variant: 'folder' | 'document';
  icon: ReactNode;
  title: string;
  subtitle?: string;
  status: ReactNode;
  size: ReactNode;
  updatedAt: string;
};

function LibraryRowShell({
  href,
  variant,
  icon,
  title,
  subtitle,
  status,
  size,
  updatedAt,
}: LibraryRowShellProps) {
  const cardClass =
    variant === 'folder'
      ? 'border border-[var(--border-default)] bg-[var(--background-elevated)]'
      : 'border border-[var(--border-default)] bg-transparent';

  return (
    <Link
      href={href}
      className={`grid grid-cols-[minmax(0,1fr)_7rem_5.5rem_7.5rem] items-center gap-3 rounded-2xl px-4 py-3 text-sm transition-colors hover:border-[var(--text-brand)]/40 ${cardClass}`}
    >
      <div className="flex min-w-0 items-center gap-3">
        {icon}
        <span className="min-w-0">
          <span
            className={`block truncate ${
              variant === 'folder'
                ? 'font-semibold text-[var(--text-primary)]'
                : 'font-medium text-[var(--text-primary)]'
            }`}
          >
            {title}
          </span>
          {subtitle ? (
            <span className="mt-0.5 block truncate text-xs font-normal text-[var(--text-tertiary)]">
              {subtitle}
            </span>
          ) : null}
        </span>
      </div>
      <div className="text-[var(--text-secondary)]">{status}</div>
      <div className="text-[var(--text-secondary)]">{size}</div>
      <div className="text-[var(--text-secondary)]">
        {formatDate(updatedAt)}
      </div>
    </Link>
  );
}

function FolderLibraryRow({ folder }: { folder: FolderSummary }) {
  return (
    <LibraryRowShell
      href={`/folders/${folder.id}`}
      variant="folder"
      title={folder.name}
      updatedAt={folder.updatedAt}
      status={<span className="text-[var(--text-tertiary)]">—</span>}
      size={<span className="text-[var(--text-tertiary)]">—</span>}
      icon={
        <span
          aria-hidden
          className={`${iconPastilleClass} bg-[var(--action-primary)]`}
        >
          <Folder
            size={16}
            fill="currentColor"
            strokeWidth={0}
            className="text-[var(--text-on-brand)]"
          />
        </span>
      }
    />
  );
}

function DocumentLibraryRow({ doc }: { doc: DocumentSummary }) {
  return (
    <LibraryRowShell
      href={`/documents/${doc.id}`}
      variant="document"
      title={doc.title}
      subtitle={doc.originalFilename}
      updatedAt={doc.updatedAt}
      status={<StatusBadge status={doc.readingStatus} />}
      size={formatBytes(doc.sizeBytes)}
      icon={
        <span
          aria-hidden
          className={`${iconPastilleClass} bg-[var(--status-success-subtle)]`}
        >
          <FileIcon size={16} strokeWidth={1.75} color="var(--icon-brand)" />
        </span>
      }
    />
  );
}

type DocumentsTableProps = {
  documents: DocumentSummary[];
  folders?: FolderSummary[];
  emptyMessage: string;
};

export function DocumentsTable({
  documents,
  folders = [],
  emptyMessage,
}: DocumentsTableProps) {
  const showEmpty = documents.length === 0 && folders.length === 0;

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-[minmax(0,1fr)_7rem_5.5rem_7.5rem] gap-3 px-4 text-xs font-medium tracking-wide text-[var(--text-tertiary)] uppercase">
        <span>Nom</span>
        <span>Statut</span>
        <span>Taille</span>
        <span>Modifié</span>
      </div>
      {folders.map((f) => (
        <FolderLibraryRow key={`folder-${f.id}`} folder={f} />
      ))}
      {documents.map((d) => (
        <DocumentLibraryRow key={d.id} doc={d} />
      ))}
      {showEmpty ? (
        <p className="rounded-2xl border border-dashed border-[var(--border-default)] px-5 py-10 text-center text-sm text-[var(--text-tertiary)]">
          {emptyMessage}
        </p>
      ) : null}
    </div>
  );
}
