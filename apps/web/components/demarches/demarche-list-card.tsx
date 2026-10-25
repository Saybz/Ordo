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
import {
  DeleteDemarcheDialog,
  DueOnDemarcheDialog,
  RenameDemarcheDialog,
} from '@/components/demarches/demarche-dialogs';
import { DemarcheDueDot } from '@/components/shell/demarche-due-dot';
import { RowMenu } from '@/components/ui/row-menu';
import { useToast } from '@/components/ui/toast-provider';
import { deleteDemarche, updateDemarche } from '@/lib/api/demarches';
import {
  demarcheDueDotLabel,
  demarcheDuePageLabel,
  demarcheDueUrgency,
} from '@/lib/demarche-due';
import { warnHaptic } from '@/lib/haptic';

const menuIconClass = 'h-4 w-4 shrink-0';

function documentCountLabel(count: number | undefined): string {
  const n = typeof count === 'number' && Number.isFinite(count) ? count : 0;
  if (n === 0) return 'Aucun document';
  if (n === 1) return '1 document';
  return `${n} documents`;
}

type DemarcheListCardProps = {
  item: DemarcheSummary;
  onChanged: (next: DemarcheSummary | null) => void;
};

/** Ligne de liste /demarches : méta + ⋮ (dans un conteneur groupé à filets). */
export function DemarcheListCard({ item, onChanged }: DemarcheListCardProps) {
  const toast = useToast();
  const urgency = demarcheDueUrgency(item.dueOn);
  const dotLabel = demarcheDueDotLabel(item.dueOn);
  const pageLabel = demarcheDuePageLabel(item.dueOn);
  const [dialog, setDialog] = useState<'rename' | 'dueOn' | 'delete' | null>(
    null,
  );
  const [pendingState, setPendingState] = useState(false);

  const dueMeta = pageLabel ? `Échéance ${pageLabel}` : 'Sans date limite';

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
          'group flex items-stretch transition-colors',
          urgency === 'overdue'
            ? 'border-l-[3px] border-l-[var(--status-error)]'
            : urgency === 'soon'
              ? 'border-l-[3px] border-l-[var(--status-warning-accent)]'
              : 'border-l-[3px] border-l-transparent',
        ].join(' ')}
      >
        <Link
          href={`/demarches/${item.id}`}
          className="grid min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-0.5 px-4 py-3 hover:bg-[var(--background-subtle)] md:grid-cols-[auto_minmax(0,1fr)_9rem_11rem] md:gap-x-4 md:px-5 md:py-3.5"
        >
          <span
            className={[
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
              urgency === 'overdue'
                ? 'bg-[var(--status-error-subtle)] text-[var(--status-error)]'
                : urgency === 'soon'
                  ? 'bg-[var(--background-subtle)] text-[var(--status-warning-accent)]'
                  : item.state === 'terminee'
                    ? 'bg-[var(--background-subtle)] text-[var(--text-tertiary)]'
                    : 'bg-[var(--background-subtle)] text-[var(--text-brand)]',
            ].join(' ')}
            aria-hidden
          >
            <Flag className="h-4 w-4" strokeWidth={1.75} />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-[var(--text-primary)]">
              {item.name}
            </span>
            {/* Mobile : docs + échéance sous le nom */}
            <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[var(--text-tertiary)] md:hidden">
              <span className="tabular-nums text-[var(--text-secondary)]">
                {documentCountLabel(item.documentCount)}
              </span>
              <span aria-hidden>·</span>
              <span
                className={
                  urgency === 'overdue'
                    ? 'text-[var(--status-error)]'
                    : urgency === 'soon'
                      ? 'text-[var(--status-warning-accent)]'
                      : undefined
                }
              >
                {dueMeta}
              </span>
            </span>
          </span>
          {/* md+ : largeurs de grille fixes → colonnes alignées d’une ligne à l’autre */}
          <span className="hidden truncate text-xs tabular-nums text-[var(--text-secondary)] md:block">
            {documentCountLabel(item.documentCount)}
          </span>
          <span
            className={`hidden truncate text-right text-xs md:block ${
              urgency === 'overdue'
                ? 'text-[var(--status-error)]'
                : urgency === 'soon'
                  ? 'text-[var(--status-warning-accent)]'
                  : 'text-[var(--text-tertiary)]'
            }`}
          >
            {dueMeta}
          </span>
        </Link>

        <div className="flex w-[4.25rem] shrink-0 items-center justify-end gap-0.5 pr-2 md:pr-3">
          {/* Place réservée : sans point, la colonne docs resterait décalée. */}
          <span className="flex h-5 w-5 items-center justify-center">
            {urgency && dotLabel ? (
              <DemarcheDueDot
                urgency={urgency}
                label={dotLabel}
                announce={false}
              />
            ) : null}
          </span>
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
