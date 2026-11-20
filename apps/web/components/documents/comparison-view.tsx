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

const LABEL_COL = 'minmax(8rem,14rem)';
const DOC_COL = 'minmax(11rem,14rem)';

/** Liste des écarts. L'aperçu s'ouvre par-dessus et se ferme sans quitter la vue. */
export function ComparisonView({
  comparison,
  focus,
  onRetry,
}: {
  comparison: Comparison;
  /** Objectif saisi à la demande — ajuste le message si aucun écart. */
  focus?: string | null;
  onRetry?: () => void;
}) {
  const docs = comparison.documents;
  const [reading, setReading] = useState<ReadingTarget | null>(null);
  const [dismissing, setDismissing] = useState(false);
  const toast = useToast();
  const router = useRouter();

  const gridCols = `${LABEL_COL} repeat(${docs.length}, ${DOC_COL})`;

  async function onEcarter() {
    if (dismissing || docs.length < 2) return;
    setDismissing(true);
    try {
      await ecarterComparisonProposal({
        documentId: docs[0]!.id,
        otherId: docs[1]!.id,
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
      <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
        {docs.map((document, index) => (
          <div key={document.id} className="min-w-[14rem] max-w-sm flex-1">
            <DocumentCard
              document={document}
              onOpen={() =>
                setReading({
                  document,
                  page: firstCitedPage(comparison.lines, index),
                })
              }
            />
          </div>
        ))}
      </div>

      {comparison.lines.length === 0 ? (
        <div className="mt-8 max-w-xl" role="status">
          <p className="text-sm text-[var(--text-primary)]">
            Aucun écart cité pour cette comparaison.
          </p>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            {focus
              ? `Ordo n’a pas trouvé de faits alignables liés à « ${focus} » dans les Notices ou le texte lu. Reformulez le focus (ex. « langues », « expérience restauration ») ou vérifiez que ces points apparaissent dans les documents.`
              : 'Ordo n’a trouvé aucun fait alignable (montant, date, langue, formation, expérience…). Les documents sont peut-être trop différents, ou trop proches sans détail utile.'}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {onRetry ? (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex h-10 cursor-pointer items-center rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]"
              >
                Relancer
              </button>
            ) : null}
            {docs.length === 2 ? (
              <button
                type="button"
                disabled={dismissing}
                onClick={() => void onEcarter()}
                className="inline-flex h-10 cursor-pointer items-center rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Écarter la proposition
              </button>
            ) : null}
            <Link
              href={`/documents/${docs[0]!.id}`}
              className="inline-flex h-10 items-center rounded-xl px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]"
            >
              Retour au document
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-8 hidden overflow-x-auto lg:block">
            <ul
              className="min-w-0"
              style={{ minWidth: `max(100%, ${8 + docs.length * 11}rem)` }}
            >
              {comparison.lines.map((line) => (
                <li
                  key={lineKey(line)}
                  className="grid gap-4 border-b border-[var(--border-default)] py-3"
                  style={{ gridTemplateColumns: gridCols }}
                >
                  <p className="sticky left-0 z-[1] bg-[var(--background-default)] text-sm font-medium text-[var(--text-primary)]">
                    {line.label}
                  </p>
                  {docs.map((document, index) => (
                    <SideValue
                      key={document.id}
                      side={line.sides[index] ?? null}
                      onOpen={(page) => setReading({ document, page })}
                    />
                  ))}
                </li>
              ))}
            </ul>
          </div>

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
                  {docs.map((document, index) => (
                    <SideValue
                      key={document.id}
                      title={document.title}
                      side={line.sides[index] ?? null}
                      onOpen={(page) => setReading({ document, page })}
                    />
                  ))}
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

function firstCitedPage(lines: ComparisonLine[], index: number): number {
  for (const line of lines) {
    const page = line.sides[index]?.page;
    if (page) return page;
  }
  return 1;
}

function lineKey(line: ComparisonLine): string {
  return [
    line.label,
    ...line.sides.map((s) => `${s?.page ?? ''}:${s?.value ?? ''}`),
  ].join('|');
}
