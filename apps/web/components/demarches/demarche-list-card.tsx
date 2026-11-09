'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Flag,
  Pencil,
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

function documentCountLabel(count: number | undefined): {
  text: string;
  empty: boolean;
} {
  const n = typeof count === 'number' && Number.isFinite(count) ? count : 0;
  if (n === 0) return { text: '—', empty: true };
  if (n === 1) return { text: '1 doc', empty: false };
  return { text: `${n} docs`, empty: false };
}

type DemarcheListCardProps = {
  item: DemarcheSummary;
  onChanged: (next: DemarcheSummary | null) => void;
};

/** Ligne de liste /demarches : dense, échéance courte, un seul signal d’urgence. */
export function DemarcheListCard({ item, onChanged }: DemarcheListCardProps) {
  const toast = useToast();
  const urgency = demarcheDueUrgency(item.dueOn);
  const dueLabel = demarcheDueListLabel(item.dueOn);
  const docs = documentCountLabel(item.documentCount);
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
          href={`/demarches/${item.id}`}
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
                    : 'bg-[var(--status-success-subtle)] text-[var(--text-brand)]',
            ].join(' ')}
            aria-hidden
          >
            <Flag className="h-3.5 w-3.5" strokeWidth={1.75} />
          </span>
          <span className="min-w-0 md:min-w-0">
            <span className="block truncate text-sm font-medium text-[var(--text-primary)]">
              {item.name}
            </span>
            <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs md:hidden">
              <span
                className={
                  docs.empty
                    ? 'text-[var(--text-tertiary)]'
                    : 'tabular-nums text-[var(--text-secondary)]'
                }
              >
                {docs.empty ? 'Aucun document' : docs.text}
              </span>
              <span className="text-[var(--text-tertiary)]" aria-hidden>
                ·
              </span>
              <span
                className={
                  urgency === 'overdue'
                    ? 'font-medium text-[var(--status-error)]'
                    : urgency === 'soon'
                      ? 'font-medium text-[var(--status-warning-accent)]'
                      : 'text-[var(--text-tertiary)]'
                }
              >
                {dueLabel}
              </span>
            </span>
          </span>
          <span
            className={`hidden truncate text-xs tabular-nums md:block ${
              docs.empty
                ? 'text-[var(--text-tertiary)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            {docs.text}
          </span>
          <span
            className={`hidden whitespace-nowrap text-right text-xs md:block ${
              urgency === 'overdue'
                ? 'font-medium text-[var(--status-error)]'
                : urgency === 'soon'
                  ? 'font-medium text-[var(--status-warning-accent)]'
                  : 'text-[var(--text-tertiary)]'
            }`}
          >
            {dueLabel}
          </span>
        </Link>

        <div className="flex shrink-0 items-center justify-end gap-0.5 pr-2 md:pr-0">
          {item.state === 'en_cours' ? (
            <button
              type="button"
              disabled={pendingState}
              onClick={() => void toggleState()}
              className="mr-0.5 hidden h-8 cursor-pointer items-center rounded-lg px-2 text-xs font-medium text-[var(--text-brand)] opacity-0 transition-opacity hover:bg-[var(--status-success-subtle)] group-hover/row:opacity-100 focus-visible:opacity-100 disabled:cursor-not-allowed disabled:opacity-50 md:inline-flex"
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
                tone: 'danger',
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
