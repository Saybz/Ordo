'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type {
  Comparison,
  ComparisonDocument,
  ComparisonLine,
  ComparisonSide,
} from '@ordo/shared-types';
import { ComparisonReader } from '@/components/documents/comparison-reader';
import { useToast } from '@/components/ui/toast-provider';
import { ecarterComparisonProposal } from '@/lib/api/comparisons';

type ReadingTarget = {
  document: ComparisonDocument;
  page: number;
};

/** Liste des écarts. L'aperçu s'ouvre par-dessus et se ferme sans quitter la vue. */
export function ComparisonView({ comparison }: { comparison: Comparison }) {
  const [first, second] = comparison.documents;
  const [reading, setReading] = useState<ReadingTarget | null>(null);
  const [dismissing, setDismissing] = useState(false);
  const toast = useToast();
  const router = useRouter();

  async function onEcarter() {
    if (dismissing) return;
    setDismissing(true);
    try {
      await ecarterComparisonProposal({
        documentId: first.id,
        otherId: second.id,
      });
      toast({ message: 'Proposition écartée' });
      router.push('/');
    } catch (err) {
      toast({
        message: err instanceof Error ? err.message : 'Impossible d’écarter',
      });
      setDismissing(false);
    }
  }

  return (
    <div>
      <div className="grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-2">
        <DocumentCard
          document={first}
          onOpen={() =>
            setReading({
              document: first,
              page: firstCitedPage(comparison.lines, 'first'),
            })
          }
        />
        <DocumentCard
          document={second}
          onOpen={() =>
            setReading({
              document: second,
              page: firstCitedPage(comparison.lines, 'second'),
            })
          }
        />
      </div>

      {comparison.lines.length === 0 ? (
        <div className="mt-8 max-w-xl" role="status">
          <p className="text-sm text-[var(--text-primary)]">
            Ces documents ne se prêtent pas à une comparaison citée.
          </p>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Ordo n’a trouvé aucun écart concret à aligner (montant, date,
            référence…). Ils sont peut-être trop différents, ou trop proches
            sans détail utile.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={dismissing}
              onClick={() => void onEcarter()}
              className="inline-flex h-10 cursor-pointer items-center rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              Écarter la proposition
            </button>
            <Link
              href={`/documents/${first.id}`}
              className="inline-flex h-10 items-center rounded-xl px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]"
            >
              Retour au document
            </Link>
          </div>
        </div>
      ) : (
        <>
          <ul className="mt-8 hidden lg:block">
            {comparison.lines.map((line) => (
              <li
                key={lineKey(line)}
                className="grid grid-cols-[minmax(8rem,14rem)_1fr_1fr] gap-4 border-b border-[var(--border-default)] py-3"
              >
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {line.label}
                </p>
                <SideValue
                  side={line.first}
                  onOpen={(page) => setReading({ document: first, page })}
                />
                <SideValue
                  side={line.second}
                  onOpen={(page) => setReading({ document: second, page })}
                />
              </li>
            ))}
          </ul>

          <ul className="mt-6 flex min-w-0 flex-col gap-3 lg:hidden">
            {comparison.lines.map((line) => (
              <li
                key={lineKey(line)}
                className="min-w-0 rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-4"
              >
                <h3 className="text-sm font-medium text-[var(--text-primary)]">
                  {line.label}
                </h3>
                <div className="mt-3 flex flex-col gap-3">
                  <SideValue
                    title={first.title}
                    side={line.first}
                    onOpen={(page) => setReading({ document: first, page })}
                  />
                  <SideValue
                    title={second.title}
                    side={line.second}
                    onOpen={(page) => setReading({ document: second, page })}
                  />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {reading ? (
        <ComparisonReader
          documentId={reading.document.id}
          title={reading.document.title}
          mimeType={reading.document.mimeType}
          page={reading.page}
          onClose={() => setReading(null)}
        />
      ) : null}
    </div>
  );
}

function DocumentCard({
  document,
  onOpen,
}: {
  document: ComparisonDocument;
  onOpen: () => void;
}) {
  return (
    <article className="min-w-0 rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold text-[var(--text-primary)]">
            {document.title}
          </h2>
          <p className="mt-2 w-fit rounded-full bg-[var(--background-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
            {document.type}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpen}
          className="inline-flex h-10 shrink-0 cursor-pointer items-center rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]"
        >
          Aperçu
        </button>
      </div>
    </article>
  );
}

function SideValue({
  side,
  title,
  onOpen,
}: {
  side: ComparisonSide | null;
  title?: string;
  onOpen: (page: number) => void;
}) {
  if (!side) {
    return (
      <div className="min-w-0">
        {title ? (
          <p className="truncate text-xs text-[var(--text-tertiary)]">
            {title}
          </p>
        ) : null}
        <p className="text-sm text-[var(--text-tertiary)]">
          <span className="sr-only">Pas de valeur citée</span>
          <span aria-hidden>—</span>
        </p>
      </div>
    );
  }

  return (
    <div className="min-w-0">
      {title ? (
        <p className="truncate text-xs text-[var(--text-tertiary)]">{title}</p>
      ) : null}
      <p className="break-words text-sm text-[var(--text-primary)]">
        {side.value}
      </p>
      <button
        type="button"
        onClick={() => onOpen(side.page)}
        className="mt-1 cursor-pointer text-sm text-[var(--text-brand)] hover:underline"
      >
        Page {side.page}
      </button>
    </div>
  );
}

function firstCitedPage(
  lines: ComparisonLine[],
  side: 'first' | 'second',
): number {
  for (const line of lines) {
    const page = line[side]?.page;
    if (page) return page;
  }
  return 1;
}

function lineKey(line: ComparisonLine): string {
  return [
    line.label,
    line.first?.page ?? '',
    line.first?.value ?? '',
    line.second?.page ?? '',
    line.second?.value ?? '',
  ].join('|');
}
