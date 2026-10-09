'use client';

import Link from 'next/link';
import { useCallback, useMemo, useState } from 'react';
import { File as FileIcon, Folder, Search } from 'lucide-react';
import type { DocumentSummary, FolderSummary } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { AppShell } from '@/components/shell/app-shell';
import { StatusBadge } from '@/components/ui/status-badge';
import { listDocuments } from '@/lib/api/documents';
import { listFolders } from '@/lib/api/folders';
import { useWhen } from '@/lib/use-when';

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

export default function DocumentsPage() {
  const { user } = useAuth();
  const [docs, setDocs] = useState<DocumentSummary[]>([]);
  const [folders, setFolders] = useState<FolderSummary[]>([]);
  const [query, setQuery] = useState('');
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setState('loading');
    try {
      const [d, f] = await Promise.all([listDocuments(), listFolders()]);
      setDocs(d);
      setFolders(f.filter((x) => x.parentId == null));
      setState('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
      setState('error');
    }
  }, []);

  useWhen(Boolean(user), load);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return docs;
    return docs.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.originalFilename.toLowerCase().includes(q),
    );
  }, [docs, query]);

  return (
    <AppShell onRefresh={() => void load()}>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold text-[var(--text-primary)]">
          Mes documents
        </h1>
      </div>

      <div className="mb-6 flex flex-wrap gap-3">
        <label className="flex min-w-[240px] flex-1 items-center gap-2 rounded-full border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm">
          <Search
            aria-hidden
            className="h-4 w-4 shrink-0 text-[var(--icon-default)]"
            strokeWidth={1.75}
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher dans mes documents…"
            className="w-full bg-transparent outline-none focus:outline-none"
          />
        </label>
      </div>

      {state === 'loading' ? (
        <p className="text-[var(--text-tertiary)]">Chargement…</p>
      ) : state === 'error' ? (
        <p className="text-[var(--status-error)]" role="alert">
          {error}
        </p>
      ) : (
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
              {folders.map((f) => (
                <tr
                  key={`folder-${f.id}`}
                  className="border-b border-[var(--border-default)]"
                >
                  <td className="px-5 py-3" colSpan={4}>
                    <Link
                      href={`/folders/${f.id}`}
                      className="inline-flex items-center gap-2 font-medium text-[var(--text-primary)] hover:text-[var(--text-brand)]"
                    >
                      <Folder
                        aria-hidden
                        className="h-4 w-4 text-[var(--icon-brand)]"
                        strokeWidth={1.75}
                      />
                      {f.name}
                    </Link>
                  </td>
                </tr>
              ))}
              {filtered.map((d) => (
                <tr
                  key={d.id}
                  className="border-b border-[var(--border-default)] last:border-0"
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--status-success-subtle)]"
                      >
                        <FileIcon
                          size={16}
                          strokeWidth={1.75}
                          color="var(--icon-brand)"
                        />
                      </span>
                      <Link
                        href={`/documents/${d.id}`}
                        className="min-w-0 font-medium text-[var(--text-primary)] hover:text-[var(--text-brand)]"
                      >
                        <span className="block truncate">{d.title}</span>
                        <span className="mt-0.5 block truncate text-xs font-normal text-[var(--text-tertiary)]">
                          {d.originalFilename}
                        </span>
                      </Link>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge status={d.readingStatus} />
                  </td>
                  <td className="px-5 py-3 text-[var(--text-secondary)]">
                    {formatBytes(d.sizeBytes)}
                  </td>
                  <td className="px-5 py-3 text-[var(--text-secondary)]">
                    {formatDate(d.createdAt)}
                  </td>
                </tr>
              ))}
              {folders.length === 0 && filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-10 text-center text-[var(--text-tertiary)]"
                  >
                    Aucun document. Importez-en un depuis la barre du haut.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      )}
    </AppShell>
  );
}
