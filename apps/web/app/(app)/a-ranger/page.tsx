'use client';

import { useCallback, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { DocumentARanger } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { DocumentsTable } from '@/components/documents/documents-table';
import { useRegisterPageRefresh } from '@/components/shell/app-shell';
import { listARanger } from '@/lib/api/documents';
import { usePollWhile } from '@/lib/use-poll-while';
import { useWhen } from '@/lib/use-when';
import { DocumentsTableSkeleton } from '@/components/ui/skeleton';

function proposalLabel(document: DocumentARanger): string {
  const path = document.rangement.path.join(' / ');
  const base = document.rangement.nouveau ? `${path} · nouveau` : path;
  const reason = document.rangement.reason?.trim();
  return reason ? `${base} · ${reason}` : base;
}

export default function ARangerPage() {
  const { user } = useAuth();
  const [docs, setDocs] = useState<DocumentARanger[]>([]);
  const [query, setQuery] = useState('');
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setState('loading');
    try {
      setDocs(await listARanger());
      setState('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
      setState('error');
    }
  }, []);

  const refreshQuiet = useCallback(async () => {
    try {
      setDocs(await listARanger());
    } catch {
      // garde l'état affiché
    }
  }, []);

  useWhen(Boolean(user), load);
  usePollWhile(
    docs.some((document) => document.readingStatus === 'en_analyse'),
    refreshQuiet,
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return docs;
    return docs.filter((document) => {
      const place = proposalLabel(document).toLowerCase();
      return (
        document.title.toLowerCase().includes(q) ||
        document.originalFilename.toLowerCase().includes(q) ||
        place.includes(q)
      );
    });
  }, [docs, query]);

  useRegisterPageRefresh(() => {
    void refreshQuiet();
  });
  return (
    <>
      <h1 className="mb-2 hidden text-2xl font-semibold text-[var(--text-primary)] md:block md:text-3xl">
        À ranger
      </h1>
      <p className="mb-6 text-sm text-[var(--text-secondary)]">
        Documents à la racine pour lesquels Ordo propose un dossier. Rien
        n&apos;est déplacé tant que vous n&apos;avez pas accepté.
      </p>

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
            placeholder="Rechercher dans À ranger…"
            className="w-full bg-transparent outline-none focus:outline-none"
          />
        </label>
      </div>

      {state === 'loading' ? (
        <DocumentsTableSkeleton />
      ) : state === 'error' ? (
        <p className="text-[var(--status-error)]" role="alert">
          {error}{' '}
          <button
            type="button"
            className="cursor-pointer underline"
            onClick={() => void load()}
          >
            Réessayer
          </button>
        </p>
      ) : (
        <DocumentsTable
          documents={filtered}
          documentSubtitle={(document) =>
            proposalLabel(document as DocumentARanger)
          }
          emptyMessage={
            docs.length === 0
              ? 'Rien à ranger.'
              : 'Aucun résultat pour cette recherche.'
          }
        />
      )}
    </>
  );
}
