'use client';

import Link from 'next/link';
import { useCallback, useState } from 'react';
import { File as FileIcon } from 'lucide-react';
import type { DocumentSummary } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { AppShell } from '@/components/shell/app-shell';
import { StatusBadge } from '@/components/ui/status-badge';
import { listDocuments } from '@/lib/api/documents';
import { useWhen } from '@/lib/use-when';

export default function FavorisPage() {
  const { user } = useAuth();
  const [docs, setDocs] = useState<DocumentSummary[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');

  const load = useCallback(async () => {
    setState('loading');
    try {
      const all = await listDocuments();
      setDocs(all.filter((d) => d.favori));
      setState('ready');
    } catch {
      setState('error');
    }
  }, []);

  useWhen(Boolean(user), load);

  return (
    <AppShell onRefresh={() => void load()}>
      <h1 className="mb-6 text-3xl font-semibold text-[var(--text-primary)]">
        Favoris
      </h1>
      {state === 'loading' ? (
        <p className="text-[var(--text-tertiary)]">Chargement…</p>
      ) : state === 'error' ? (
        <p className="text-[var(--status-error)]">Impossible de charger.</p>
      ) : docs.length === 0 ? (
        <p className="text-sm text-[var(--text-tertiary)]">
          Aucun document favori pour le moment.
        </p>
      ) : (
        <ul className="divide-y divide-[var(--border-default)] rounded-3xl border border-[var(--border-default)] bg-[var(--background-elevated)]">
          {docs.map((d) => (
            <li key={d.id} className="flex items-center gap-3 px-5 py-3">
              <span
                aria-hidden
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--status-success-subtle)]"
              >
                <FileIcon
                  className="h-4 w-4 text-[var(--icon-brand)]"
                  strokeWidth={1.75}
                />
              </span>
              <Link
                href={`/documents/${d.id}`}
                className="flex-1 font-medium text-[var(--text-primary)] hover:text-[var(--text-brand)]"
              >
                {d.title}
              </Link>
              <StatusBadge status={d.readingStatus} />
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}
