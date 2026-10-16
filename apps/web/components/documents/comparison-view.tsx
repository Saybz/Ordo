'use client';

import { useState } from 'react';
import type {
  Comparison,
  ComparisonDocument,
  ComparisonLine,
  ComparisonSide,
} from '@ordo/shared-types';
import { ComparisonReader } from '@/components/documents/comparison-reader';

type ReadingTarget = {
  document: ComparisonDocument;
  page: number;
};

/** Liste des écarts. L'aperçu s'ouvre par-dessus et se ferme sans quitter la vue. */
export function ComparisonView({ comparison }: { comparison: Comparison }) {
  const [first, second] = comparison.documents;
  const [reading, setReading] = useState<ReadingTarget | null>(null);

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
        <p className="mt-8 text-sm text-[var(--text-secondary)]">
          Aucun écart cité
        </p>
      ) : (
        <>
          <div className="mt-8 hidden lg:block">
            <div className="sticky top-[4.75rem] z-10 grid grid-cols-[minmax(8rem,14rem)_1fr_1fr] gap-4 border-b border-[var(--border-default)] bg-[var(--background-default)] py-2 text-xs font-medium text-[var(--text-tertiary)]">
              <span className="sr-only">Écart</span>
              <span className="col-start-2 truncate">{first.title}</span>
              <span className="truncate">{second.title}</span>
            </div>
            <ul>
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
