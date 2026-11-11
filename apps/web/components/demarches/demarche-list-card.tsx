'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Flag,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { DemarcheSummary } from '@ordo/shared-types';
import { DEMARCHE_LIST_GRID_MD } from '@/components/demarches/demarche-list-grid';
import {
  DeleteDemarcheDialog,
  DueOnDemarcheDialog,
  RenameDemarcheDialog,
} from '@/components/demarches/demarche-dialogs';
import { RowMenu } from '@/components/ui/row-menu';
import { useToast } from '@/components/ui/toast-provider';
import { deleteDemarche, updateDemarche } from '@/lib/api/demarches';
import { demarcheDueListLabel, demarcheDueUrgency } from '@/lib/demarche-due';
import { warnHaptic } from '@/lib/haptic';

const menuIconClass = 'h-4 w-4 shrink-0';

const hoverActionClass =
  'mr-0.5 hidden h-8 cursor-pointer items-center rounded-lg px-2 text-xs font-medium opacity-0 transition-opacity group-hover/row:opacity-100 focus-visible:opacity-100 disabled:cursor-not-allowed disabled:opacity-50 md:inline-flex';

function documentCountLabel(
  count: number | undefined,
  emptyCta: boolean,
): { text: string; empty: boolean } {
  const n = typeof count === 'number' && Number.isFinite(count) ? count : 0;
  if (n === 0) {
    return { text: emptyCta ? 'Ajouter' : 'Aucun', empty: true };
  }
  if (n === 1) return { text: '1 doc', empty: false };
  return { text: `${n} docs`, empty: false };
}

function DueBadge({
  urgency,
  label,
}: {
  urgency: ReturnType<typeof demarcheDueUrgency>;
  label: string;
}) {
  if (urgency === 'overdue' || urgency === 'soon') {
    return (
      <span
        className={`inline-flex max-w-full truncate rounded-full px-2 py-0.5 text-xs font-medium ${
          urgency === 'overdue'
            ? 'bg-[var(--status-error-subtle)] text-[var(--status-error)]'
            : 'bg-[var(--status-warning-subtle)] text-[var(--status-warning-accent)]'
        }`}
      >
        {label}
      </span>
    );
  }
  return (
    <span className="truncate text-xs text-[var(--text-tertiary)]">
      {label}
    </span>
  );
}

type DemarcheListCardProps = {
  item: DemarcheSummary;
  onChanged: (next: DemarcheSummary | null) => void;
};

/** Ligne de liste /demarches : dense, échéance courte, un seul signal d’urgence. */
export function DemarcheListCard({ item, onChanged }: DemarcheListCardProps) {
  const router = useRouter();
  const toast = useToast();
  const urgency = demarcheDueUrgency(item.dueOn);
  const dueLabel = demarcheDueListLabel(item.dueOn);
  const emptyDocsCta = item.state === 'en_cours' && item.documentCount === 0;
  const docs = documentCountLabel(item.documentCount, emptyDocsCta);
  const [dialog, setDialog] = useState<'rename' | 'dueOn' | 'delete' | null>(
    null,
  );
  const [pendingState, setPendingState] = useState(false);

  async function toggleState() {
    if (pendingState) return;
    setPendingState(true);
    try {
      const next = item.state === 'en_cours' ? 'terminee' : 'en_cours';
      onChanged(await updateDemarche(item.id, { state: next }));
    } catch (err) {
      toast({
        message: err instanceof Error ? err.message : 'Mise à jour impossible',
      });
    } finally {
      setPendingState(false);
    }
  }

  return (
    <>
      <li
        className={[
          'group/row relative flex items-stretch transition-colors hover:bg-[var(--background-subtle)]',
          DEMARCHE_LIST_GRID_MD,
          'md:py-3',
          urgency === 'overdue'
            ? 'border-l-[3px] border-l-[var(--status-error)]'
            : urgency === 'soon'
              ? 'border-l-[3px] border-l-[var(--status-warning-accent)]'
              : 'border-l-[3px] border-l-transparent',
        ].join(' ')}
      >
        <Link
          href={
            emptyDocsCta
              ? `/demarches/${item.id}?ajouter=1`
              : `/demarches/${item.id}`
          }
          className="flex min-w-0 flex-1 items-center gap-x-3 px-3.5 py-2.5 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--action-primary)] md:contents md:p-0"
        >
          <span
            className={[
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
              urgency === 'overdue'
                ? 'bg-[var(--status-error-subtle)] text-[var(--status-error)]'
                : urgency === 'soon'
                  ? 'bg-[var(--status-warning-subtle)] text-[var(--status-warning-accent)]'
                  : item.state === 'terminee'
                    ? 'bg-[var(--background-subtle)] text-[var(--text-tertiary)]'
                    : 'bg-[var(--background-subtle)] text-[var(--text-tertiary)]',
            ].join(' ')}
            aria-hidden
          >
            <Flag className="h-3.5 w-3.5" strokeWidth={1.75} />
          </span>
          <span className="min-w-0 md:min-w-0">
            <span className="block truncate text-sm font-medium text-[var(--text-primary)]">
              {item.name}
            </span>
            {item.state === 'en_cours' ? (
              <span className="mt-0.5 block truncate text-sm leading-snug">
                {item.nextAction ? (
                  <>
                    <span className="text-[var(--text-tertiary)]">
                      Ensuite ·{' '}
                    </span>
                    <span className="text-[var(--text-secondary)]">
                      {item.nextAction}
                    </span>
                  </>
                ) : (
                  <span className="text-xs text-[var(--text-tertiary)]">
                    Pas d’étape pour l’instant
                  </span>
                )}
              </span>
            ) : null}
            <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs md:hidden">
              <span
                className={
                  emptyDocsCta
                    ? 'font-medium text-[var(--text-brand)]'
                    : docs.empty
                      ? 'text-[var(--text-tertiary)]'
                      : 'tabular-nums text-[var(--text-secondary)]'
                }
              >
                {emptyDocsCta
                  ? 'Ajouter un document'
                  : docs.empty
                    ? 'Aucun document'
                    : docs.text}
              </span>
              <DueBadge urgency={urgency} label={dueLabel} />
            </span>
          </span>
          <span
            className={`hidden truncate text-xs tabular-nums md:block ${
              emptyDocsCta
                ? 'font-medium text-[var(--text-brand)]'
                : docs.empty
                  ? 'text-[var(--text-tertiary)]'
                  : 'text-[var(--text-secondary)]'
            }`}
          >
            {docs.text}
          </span>
          <span className="hidden h-8 items-center justify-self-end md:inline-flex">
            <DueBadge urgency={urgency} label={dueLabel} />
          </span>
        </Link>

        <div className="flex h-auto min-w-0 shrink-0 items-center justify-end gap-0.5 self-center pr-2 md:h-8 md:pr-0">
          {item.state === 'en_cours' ? (
            <button
              type="button"
              disabled={pendingState}
              onClick={() => void toggleState()}
              className={`${hoverActionClass} text-[var(--text-brand)] hover:bg-[var(--status-success-subtle)]`}
            >
              Terminer
            </button>
          ) : null}
          <RowMenu
            label={`Actions pour ${item.name}`}
            ellipsis="vertical"
            items={[
              {
                label: item.state === 'en_cours' ? 'Terminer' : 'Rouvrir',
                icon:
                  item.state === 'en_cours' ? (
                    <CheckCircle2 className={menuIconClass} aria-hidden />
                  ) : (
                    <RotateCcw className={menuIconClass} aria-hidden />
                  ),
                onSelect: () => void toggleState(),
              },
              ...(emptyDocsCta
                ? [
                    {
                      label: 'Ajouter des documents',
                      icon: <Plus className={menuIconClass} aria-hidden />,
                      onSelect: () =>
                        router.push(`/demarches/${item.id}?ajouter=1`),
                    },
                  ]
                : []),
              {
                label: 'Renommer',
                icon: <Pencil className={menuIconClass} aria-hidden />,
                onSelect: () => setDialog('rename'),
              },
              {
                label: 'Date limite…',
                icon: <Calendar className={menuIconClass} aria-hidden />,
                onSelect: () => setDialog('dueOn'),
              },
              {
                label: 'Supprimer',
                icon: <Trash2 className={menuIconClass} aria-hidden />,
                onSelect: () => setDialog('delete'),
                tone: 'danger' as const,
              },
            ]}
          />
        </div>
      </li>

      <RenameDemarcheDialog
        open={dialog === 'rename'}
        name={item.name}
        onClose={() => setDialog(null)}
        onConfirm={async (name) => {
          onChanged(await updateDemarche(item.id, { name }));
        }}
      />
      <DueOnDemarcheDialog
        open={dialog === 'dueOn'}
        dueOn={item.dueOn}
        onClose={() => setDialog(null)}
        onConfirm={async (dueOn) => {
          onChanged(await updateDemarche(item.id, { dueOn }));
        }}
      />
      <DeleteDemarcheDialog
        open={dialog === 'delete'}
        name={item.name}
        onClose={() => setDialog(null)}
        onConfirm={async () => {
          await deleteDemarche(item.id);
          warnHaptic();
          toast({ message: 'Démarche supprimée.' });
          onChanged(null);
        }}
      />
    </>
  );
}
