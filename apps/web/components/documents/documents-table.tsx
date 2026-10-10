import type { ReactNode } from 'react';
import Link from 'next/link';
import { File as FileIcon } from 'lucide-react';
import type { DocumentSummary } from '@ordo/shared-types';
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

function DocumentTableRow({ doc }: { doc: DocumentSummary }) {
  return (
    <tr className="border-b border-[var(--border-default)] last:border-0">
      <td className="px-5 py-3">
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--status-success-subtle)]"
          >
            <FileIcon size={16} strokeWidth={1.75} color="var(--icon-brand)" />
          </span>
          <Link
            href={`/documents/${doc.id}`}
            className="min-w-0 font-medium text-[var(--text-primary)] hover:text-[var(--text-brand)]"
          >
            <span className="block truncate">{doc.title}</span>
            <span className="mt-0.5 block truncate text-xs font-normal text-[var(--text-tertiary)]">
              {doc.originalFilename}
            </span>
          </Link>
        </div>
      </td>
      <td className="px-5 py-3">
        <StatusBadge status={doc.readingStatus} />
      </td>
      <td className="px-5 py-3 text-[var(--text-secondary)]">
        {formatBytes(doc.sizeBytes)}
      </td>
      <td className="px-5 py-3 text-[var(--text-secondary)]">
        {formatDate(doc.createdAt)}
      </td>
    </tr>
  );
}

type DocumentsTableProps = {
  documents: DocumentSummary[];
  emptyMessage: string;
  /** Lignes avant les documents (ex. dossiers racine sur Mes documents). */
  prefixRows?: ReactNode;
};

export function DocumentsTable({
  documents,
  emptyMessage,
  prefixRows,
}: DocumentsTableProps) {
  const showEmpty =
    documents.length === 0 &&
    (prefixRows == null ||
      (Array.isArray(prefixRows) && prefixRows.length === 0));

  return (
    <div className="overflow-hidden rounded-3xl border border-[var(--border-default)] bg-[var(--background-elevated)]">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-[var(--border-default)] text-[var(--text-tertiary)]">
          <tr>
            <th className="px-5 py-3 font-medium">Nom</th>
            <th className="px-5 py-3 font-medium">Statut</th>
            <th className="px-5 py-3 font-medium">Taille</th>
            <th className="px-5 py-3 font-medium">Date d&apos;ajout</th>
          </tr>
        </thead>
        <tbody>
          {prefixRows}
          {documents.map((d) => (
            <DocumentTableRow key={d.id} doc={d} />
          ))}
          {showEmpty ? (
            <tr>
              <td
                colSpan={4}
                className="px-5 py-10 text-center text-[var(--text-tertiary)]"
              >
                {emptyMessage}
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}
