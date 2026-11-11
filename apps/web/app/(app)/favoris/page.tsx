'use client';

import { useCallback, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { DocumentSummary } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { DocumentsTable } from '@/components/documents/documents-table';
import { useRegisterPageRefresh } from '@/components/shell/app-shell';
import { listDocuments } from '@/lib/api/documents';
import { usePollWhile } from '@/lib/use-poll-while';
import { useWhen } from '@/lib/use-when';
import { pageMeasure } from '@/lib/page-measure';
import { DocumentsTableSkeleton } from '@/components/ui/skeleton';

export default function FavorisPage() {
  const { user } = useAuth();
  const [docs, setDocs] = useState<DocumentSummary[]>([]);
  const [query, setQuery] = useState('');
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setState('loading');
    try {
      const all = await listDocuments();
      setDocs(all.filter((d) => d.favori));
      setState('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
      setState('error');
    }
  }, []);

  const refreshQuiet = useCallback(async () => {
    try {
      const all = await listDocuments();
      setDocs(all.filter((d) => d.favori));
    } catch {
      // garde l'état affiché
    }
  }, []);

  useWhen(Boolean(user), load);
  usePollWhile(
    docs.some((d) => d.readingStatus === 'en_analyse'),
    refreshQuiet,
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return docs;
    return docs.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.originalFilename.toLowerCase().includes(q),
    );
  }, [docs, query]);

  useRegisterPageRefresh(() => {
    void refreshQuiet();
  });
  return (
    <div className={pageMeasure.library}>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="hidden text-2xl font-semibold text-[var(--text-primary)] md:block md:text-3xl">
          Favoris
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
            placeholder="Rechercher dans les favoris…"
            className="w-full bg-transparent outline-none focus:outline-none"
          />
        </label>
      </div>

      {state === 'loading' ? (
        <DocumentsTableSkeleton />
      ) : state === 'error' ? (
        <p className="text-[var(--status-error)]" role="alert">
          {error}
        </p>
      ) : (
        <DocumentsTable
          documents={filtered}
          emptyMessage={
            docs.length === 0
              ? 'Aucun document favori pour le moment.'
              : 'Aucun résultat pour cette recherche.'
          }
          emptyAction={
            docs.length === 0
              ? { label: 'Mes documents', href: '/documents' }
              : undefined
          }
        />
      )}
    </div>
  );
}
