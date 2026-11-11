'use client';

import Link from 'next/link';
import type {
  DocumentDemarcheLink,
  DocumentDemarcheSuggestion,
} from '@ordo/shared-types';

const linkAction =
  'cursor-pointer text-sm font-medium text-[var(--text-secondary)] underline-offset-2 hover:text-[var(--text-primary)] hover:underline disabled:cursor-not-allowed disabled:opacity-60 disabled:no-underline';

const btnPrimary =
  'inline-flex h-8 shrink-0 cursor-pointer items-center rounded-xl bg-[var(--action-primary)] px-2.5 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60';

type DemarcheBandProps = {
  demarches: DocumentDemarcheLink[];
  suggestions: DocumentDemarcheSuggestion[];
  pendingId: string | null;
  error: string | null;
  onAdd: (demarcheId: string) => void;
  onRemove: (demarcheId: string) => void;
  onOpenPicker: () => void;
};

/**
 * Liens Démarche sur la fiche : déjà liées (« Dans : … ») + suggestions
 * déterministes (« Ajouter à … »), sans effet tant qu’on n’a pas cliqué.
 */
export function DemarcheBand({
  demarches,
  suggestions,
  pendingId,
  error,
  onAdd,
  onRemove,
  onOpenPicker,
}: DemarcheBandProps) {
  const hasLinks = demarches.length > 0;
  const hasSuggestions = suggestions.length > 0;
  if (!hasLinks && !hasSuggestions) return null;

  return (
    <section className="w-fit max-w-full space-y-2">
      {hasLinks ? (
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--background-subtle)] px-3.5 py-2.5">
          <p className="text-xs font-medium tracking-wide text-[var(--text-tertiary)] uppercase">
            Dans
          </p>
          <ul className="mt-1.5 flex flex-col gap-1.5">
            {demarches.map((d) => (
              <li
                key={d.id}
                className="flex flex-wrap items-center gap-x-3 gap-y-1"
              >
                <Link
                  href={`/demarches/${d.id}`}
                  className="text-sm font-medium text-[var(--text-primary)] hover:underline"
                >
                  {d.name}
                </Link>
                <button
                  type="button"
                  className={linkAction}
                  disabled={pendingId === d.id}
                  onClick={() => onRemove(d.id)}
                >
                  {pendingId === d.id ? 'Retrait…' : 'Retirer'}
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className={`${linkAction} mt-2`}
            disabled={pendingId != null}
            onClick={onOpenPicker}
          >
            Autre démarche…
          </button>
        </div>
      ) : null}

      {hasSuggestions ? (
        <ul className="flex flex-col gap-2">
          {suggestions.map((s) => (
            <li
              key={s.id}
              className="rounded-2xl border border-[var(--border-default)] bg-[var(--background-subtle)] px-3.5 py-2.5"
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    Ajouter à {s.name}&nbsp;?
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {s.reason}
                  </p>
                </div>
                <button
                  type="button"
                  className={btnPrimary}
                  disabled={pendingId != null}
                  onClick={() => onAdd(s.id)}
                >
                  {pendingId === s.id ? 'Ajout…' : 'Ajouter'}
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {error ? (
        <p className="text-xs text-[var(--status-error)]" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
