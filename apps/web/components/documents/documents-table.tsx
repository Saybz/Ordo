import type { ReactNode } from 'react';
import Link from 'next/link';
import { File as FileIcon, Folder } from 'lucide-react';
import type { DocumentSummary, FolderSummary } from '@ordo/shared-types';
import { ARangerBadge } from '@/components/ui/a-ranger-badge';
import { EmptyState } from '@/components/ui/empty-state';
import { MailBadge } from '@/components/ui/mail-badge';
import { NouveauBadge } from '@/components/ui/nouveau-badge';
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

/** Mobile : carte (nom + ⋮). Tablette : sans Taille. Ordinateur : toutes les colonnes. */
function rowGrid(withActions: boolean): string {
  return withActions
    ? 'grid-cols-[minmax(0,1fr)_2.5rem] md:grid-cols-[minmax(0,1fr)_7rem_7.5rem_2.5rem] lg:grid-cols-[minmax(0,1fr)_7rem_5.5rem_7.5rem_2.5rem]'
    : 'grid-cols-1 md:grid-cols-[minmax(0,1fr)_7rem_7.5rem] lg:grid-cols-[minmax(0,1fr)_7rem_5.5rem_7.5rem]';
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
  /** Statut repris sous le titre en mobile (colonnes masquées) ; absent pour un Folder. */
  mobileStatus?: ReactNode;
  size: ReactNode;
  updatedAt: string;
  withActions: boolean;
  action?: ReactNode;
  /** Sous la ligne, sur toute la largeur (extraits de recherche). */
  details?: ReactNode;
};

function LibraryRowShell({
  href,
  variant,
  icon,
  title,
  subtitle,
  status,
  mobileStatus,
  size,
  updatedAt,
  withActions,
  action,
  details,
}: LibraryRowShellProps) {
  const cardClass =
    variant === 'folder'
      ? 'border border-[var(--border-default)] bg-[var(--background-elevated)]'
      : 'border border-[var(--border-default)] bg-transparent';

  return (
    <div
      className={`grid ${rowGrid(withActions)} items-center gap-3 rounded-2xl px-4 py-3 text-sm transition-colors hover:border-[var(--text-brand)]/40 ${cardClass}`}
    >
      <Link
        href={href}
        className="flex min-w-0 items-center gap-3 hover:text-[var(--text-brand)]"
      >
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
            <span className="mt-0.5 hidden truncate text-xs font-normal text-[var(--text-tertiary)] md:block">
              {subtitle}
            </span>
          ) : null}
          <span className="mt-1 flex items-center gap-2 text-xs font-normal text-[var(--text-tertiary)] md:hidden">
            {mobileStatus}
            <span>{formatDate(updatedAt)}</span>
          </span>
        </span>
      </Link>
      <div className="hidden text-[var(--text-secondary)] md:block">
        {status}
      </div>
      <div className="hidden text-[var(--text-secondary)] lg:block">{size}</div>
      <div className="hidden text-[var(--text-secondary)] md:block">
        {formatDate(updatedAt)}
      </div>
      {withActions ? <div className="justify-self-end">{action}</div> : null}
      {details ? <div className="col-span-full">{details}</div> : null}
    </div>
  );
}

function FolderLibraryRow({
  folder,
  withActions,
  action,
}: {
  folder: FolderSummary;
  withActions: boolean;
  action?: ReactNode;
}) {
  return (
    <LibraryRowShell
      withActions={withActions}
      action={action}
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

function DocumentMarks({ doc }: { doc: DocumentSummary }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {doc.openedAt == null ? <NouveauBadge /> : null}
      {doc.aRanger ? <ARangerBadge /> : null}
      {doc.source === 'gmail' ? <MailBadge /> : null}
      <StatusBadge status={doc.readingStatus} />
    </span>
  );
}

function DocumentLibraryRow({
  doc,
  withActions,
  action,
  subtitle,
  details,
}: {
  doc: DocumentSummary;
  withActions: boolean;
  action?: ReactNode;
  subtitle?: string;
  details?: ReactNode;
}) {
  return (
    <LibraryRowShell
      href={`/documents/${doc.id}`}
      variant="document"
      title={doc.title}
      subtitle={subtitle ?? doc.originalFilename}
      updatedAt={doc.updatedAt}
      status={<DocumentMarks doc={doc} />}
      mobileStatus={<DocumentMarks doc={doc} />}
      size={formatBytes(doc.sizeBytes)}
      icon={
        <span
          aria-hidden
          className={`${iconPastilleClass} bg-[var(--status-success-subtle)]`}
        >
          <FileIcon size={16} strokeWidth={1.75} color="var(--icon-brand)" />
        </span>
      }
      withActions={withActions}
      action={action}
      details={details}
    />
  );
}

type DocumentsTableProps = {
  documents: DocumentSummary[];
  folders?: FolderSummary[];
  emptyMessage: string;
  emptyAction?:
    | { label: string; href: string }
    | { label: string; onClick: () => void };
  /** Colonne ⋮ des lignes Document (déplacer, copier). */
  renderDocumentActions?: (doc: DocumentSummary) => ReactNode;
  /** Colonne ⋮ des lignes Folder (déplacer). */
  renderFolderActions?: (folder: FolderSummary) => ReactNode;
  /** Sous le titre, à la place du nom de fichier (emplacement sur Non lus / Récents). */
  documentSubtitle?: (doc: DocumentSummary) => string;
  /** Sous la ligne Document (extraits de recherche). */
  renderDocumentDetails?: (doc: DocumentSummary) => ReactNode;
};

export function DocumentsTable({
  documents,
  folders = [],
  emptyMessage,
  emptyAction,
  renderDocumentActions,
  renderFolderActions,
  documentSubtitle,
  renderDocumentDetails,
}: DocumentsTableProps) {
  const showEmpty = documents.length === 0 && folders.length === 0;
  const withActions = Boolean(renderDocumentActions ?? renderFolderActions);

  return (
    <div className="space-y-2">
      <div
        className={`hidden md:grid ${rowGrid(withActions)} gap-3 px-4 text-xs font-medium tracking-wide text-[var(--text-tertiary)] uppercase`}
      >
        <span>Nom</span>
        <span>Statut</span>
        <span className="hidden lg:block">Taille</span>
        <span>Modifié</span>
        {withActions ? <span className="sr-only">Actions</span> : null}
      </div>
      {showEmpty ? (
        <EmptyState message={emptyMessage} action={emptyAction} />
      ) : (
        <div className="ordo-list-stagger space-y-2">
          {folders.map((f) => (
            <FolderLibraryRow
              key={`folder-${f.id}`}
              folder={f}
              withActions={withActions}
              action={renderFolderActions?.(f)}
            />
          ))}
          {documents.map((d) => (
            <DocumentLibraryRow
              key={d.id}
              doc={d}
              withActions={withActions}
              action={renderDocumentActions?.(d)}
              subtitle={documentSubtitle?.(d)}
              details={renderDocumentDetails?.(d)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
