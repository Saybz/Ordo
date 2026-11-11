'use client';

import { useParams, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useState } from 'react';
import type { Comparison } from '@ordo/shared-types';
import { DemoLimitNotice } from '@/components/ask/demo-limit-notice';
import { ComparisonView } from '@/components/documents/comparison-view';
import { NavBackLink } from '@/components/shell/nav-back-link';
import { ComparisonSkeleton } from '@/components/ui/skeleton';
import { compareDocuments } from '@/lib/api/documents';
import { demoLimitFromError, type DemoLimitInfo } from '@/lib/demo-limit';
import { pageMeasure } from '@/lib/page-measure';
import { useWhen } from '@/lib/use-when';

export default function CompareDocumentPage() {
  return (
    <Suspense fallback={<ComparisonSkeleton />}>
      <CompareDocument />
    </Suspense>
  );
}

function CompareDocument() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const id = params.id;
  const otherId = searchParams.get('avec');
  const [comparison, setComparison] = useState<Comparison | null>(null);
  const [limit, setLimit] = useState<DemoLimitInfo | null>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error' | 'missing'>(
    otherId ? 'loading' : 'missing',
  );

  const load = useCallback(async () => {
    if (!id || !otherId) return;
    setPhase('loading');
    setComparison(null);
    setLimit(null);
    try {
      setComparison(await compareDocuments(id, otherId));
      setPhase('ready');
    } catch (err) {
      setLimit(demoLimitFromError(err));
      setPhase('error');
    }
  }, [id, otherId]);

  useWhen(Boolean(id && otherId), load);

  const columnTitles =
    phase === 'ready' && comparison ? comparison.documents : null;

  return (
    <>
      <div className="sticky -top-[calc(1.5rem+1px)] z-20 -mx-4 -mt-6 mb-6 border-b border-[var(--border-default)] bg-[var(--background-default)] px-4 pt-3 md:-top-8 md:-mx-6 md:-mt-8 md:px-6 lg:-top-10 lg:-mx-10 lg:-mt-10 lg:px-10">
        <div className={`mx-auto ${pageMeasure.list}`}>
          <p className="text-sm text-[var(--text-tertiary)]">
            <NavBackLink
              fallbackHref={`/documents/${id}`}
              fallbackLabel="Document"
              arrow
            />
          </p>
          <h1 className="mt-1 text-lg font-semibold text-[var(--text-primary)] md:text-xl">
            Comparaison
          </h1>
          {columnTitles ? (
            <div className="mt-3 hidden grid-cols-[minmax(8rem,14rem)_1fr_1fr] gap-4 border-t border-[var(--border-default)] pt-2 pb-2 text-xs font-medium text-[var(--text-tertiary)] lg:grid">
              <span className="sr-only">Écart</span>
              <span className="col-start-2 truncate">
                {columnTitles[0].title}
              </span>
              <span className="truncate">{columnTitles[1].title}</span>
            </div>
          ) : (
            <div className="pb-3" />
          )}
        </div>
      </div>

      <div className={`mx-auto ${pageMeasure.list}`}>
        {phase === 'missing' ? (
          <p className="text-sm text-[var(--text-secondary)]">
            Choisis un document à comparer.
          </p>
        ) : phase === 'loading' ? (
          <div role="status" aria-live="polite">
            <p className="text-sm text-[var(--text-tertiary)]">
              Comparaison en cours…
            </p>
            <ComparisonSkeleton />
          </div>
        ) : phase === 'error' || !comparison ? (
          limit ? (
            <DemoLimitNotice limit={limit} onRetry={() => void load()} />
          ) : (
            <div role="alert">
              <p className="text-sm text-[var(--status-error)]">
                Ordo n’a pas pu comparer ces documents.
              </p>
              <button
                type="button"
                onClick={() => void load()}
                className="mt-4 inline-flex h-10 cursor-pointer items-center rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]"
              >
                Relancer
              </button>
            </div>
          )
        ) : (
          <ComparisonView comparison={comparison} />
        )}
      </div>
    </>
  );
}
