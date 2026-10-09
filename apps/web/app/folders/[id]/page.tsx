'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useState } from 'react';
import { File as FileIcon, Folder } from 'lucide-react';
import type { FolderDetail } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { AppShell } from '@/components/shell/app-shell';
import { getFolder } from '@/lib/api/folders';
import { useWhen } from '@/lib/use-when';

export default function FolderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [folder, setFolder] = useState<FolderDetail | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setState('loading');
    try {
      setFolder(await getFolder(id));
      setState('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
      setState('error');
    }
  }, [id]);

  useWhen(Boolean(user), load);

  return (
    <AppShell>
      <p className="mb-4 text-sm text-[var(--text-tertiary)]">
        <Link href="/documents" className="hover:text-[var(--text-brand)]">
          ← Documents
        </Link>
        {folder ? ` / ${folder.name}` : null}
      </p>

      {state === 'loading' ? (
        <p className="text-[var(--text-tertiary)]">Chargement…</p>
      ) : state === 'error' || !folder ? (
        <p className="text-[var(--status-error)]" role="alert">
          {error ?? 'Dossier introuvable'}
        </p>
      ) : (
        <>
          <h1 className="mb-6 text-3xl font-semibold text-[var(--text-primary)]">
            {folder.name}
          </h1>

          <section className="mb-8">
            <h2 className="mb-3 text-sm font-semibold text-[var(--text-secondary)]">
              Sous-dossiers
            </h2>
            {folder.children.length === 0 ? (
              <p className="text-sm text-[var(--text-tertiary)]">Aucun</p>
            ) : (
              <ul className="space-y-2">
                {folder.children.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/folders/${c.id}`}
                      className="inline-flex items-center gap-2 text-[var(--text-brand)]"
                    >
                      <Folder
                        aria-hidden
                        className="h-4 w-4"
                        strokeWidth={1.75}
                      />
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h2 className="mb-3 text-sm font-semibold text-[var(--text-secondary)]">
              Documents
            </h2>
            {folder.documents.length === 0 ? (
              <p className="text-sm text-[var(--text-tertiary)]">
                Aucun document lié directement à ce dossier.
              </p>
            ) : (
              <ul className="space-y-2">
                {folder.documents.map((d) => (
                  <li key={d.id}>
                    <Link
                      href={`/documents/${d.id}`}
                      className="inline-flex items-center gap-3 text-[var(--text-primary)] hover:text-[var(--text-brand)]"
                    >
                      <span
                        aria-hidden
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--status-success-subtle)]"
                      >
                        <FileIcon
                          className="h-4 w-4 text-[var(--icon-brand)]"
                          strokeWidth={1.75}
                        />
                      </span>
                      {d.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </AppShell>
  );
}
