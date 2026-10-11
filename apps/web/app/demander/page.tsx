'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useState } from 'react';
import type { AskResponse } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { AppShell } from '@/components/shell/app-shell';
import { askOrdo } from '@/lib/api/ask';
import { useWhen } from '@/lib/use-when';

function DemanderResult() {
  const { user } = useAuth();
  const params = useSearchParams();
  const question = params.get('q')?.trim() ?? '';
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'error'>(
    question ? 'loading' : 'idle',
  );
  const [result, setResult] = useState<AskResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!question) {
      setState('idle');
      setResult(null);
      return;
    }
    setState('loading');
    try {
      setResult(await askOrdo(question));
      setState('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
      setState('error');
    }
  }, [question]);

  useWhen(Boolean(user) && question.length > 0, load);

  return (
    <>
      <h1 className="mb-2 text-2xl font-semibold text-[var(--text-primary)] md:text-3xl">
        Demander à Ordo
      </h1>
      {question ? (
        <p className="mb-6 text-sm text-[var(--text-secondary)]">
          « {question} »
        </p>
      ) : (
        <p className="mb-6 text-sm text-[var(--text-secondary)]">
          Posez une question depuis la barre du haut. La réponse s&apos;appuie
          sur le texte de vos documents.
        </p>
      )}

      {state === 'loading' ? (
        <p className="text-[var(--text-tertiary)]">
          Recherche dans vos documents…
        </p>
      ) : state === 'error' ? (
        <p className="text-[var(--status-error)]" role="alert">
          {error}
        </p>
      ) : state === 'ready' && result ? (
        <div className="space-y-6">
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-primary)]">
            {result.answer}
          </p>
          {result.sources.length > 0 ? (
            <section>
              <h2 className="mb-3 text-xs font-medium tracking-wide text-[var(--text-tertiary)] uppercase">
                Passages utilisés
              </h2>
              <ul className="space-y-3">
                {result.sources.map((source, index) => (
                  <li
                    key={`${source.documentId}-${source.page}`}
                    className="rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-3 text-sm"
                  >
                    <p className="font-medium text-[var(--text-primary)]">
                      [{index + 1}]{' '}
                      <Link
                        href={`/documents/${source.documentId}`}
                        className="hover:text-[var(--text-brand)]"
                      >
                        {source.title}
                      </Link>
                      <span className="ml-2 font-normal text-[var(--text-tertiary)]">
                        Page {source.page}
                      </span>
                    </p>
                    <p className="mt-1 text-[var(--text-secondary)]">
                      « {source.excerpt} »
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

export default function DemanderPage() {
  return (
    <AppShell>
      <Suspense
        fallback={<p className="text-[var(--text-tertiary)]">Chargement…</p>}
      >
        <DemanderResult />
      </Suspense>
    </AppShell>
  );
}
