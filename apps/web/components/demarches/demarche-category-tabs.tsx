'use client';

import type { DemarcheState } from '@ordo/shared-types';

export type DemarcheCategory = DemarcheState;

type DemarcheCategoryTabsProps = {
  value: DemarcheCategory;
  enCoursCount: number;
  termineesCount: number;
  overdueCount: number;
  onChange: (value: DemarcheCategory) => void;
};

/**
 * Bascule En cours / Terminées avec compteurs.
 * Track en `w-fit` (pas de barre vide sur desktop) ; sélection = brand light
 * comme la pastille de la bottom nav.
 */
export function DemarcheCategoryTabs({
  value,
  enCoursCount,
  termineesCount,
  overdueCount,
  onChange,
}: DemarcheCategoryTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Catégorie de démarches"
      className="inline-flex w-fit max-w-full rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] p-1"
    >
      <CategoryTab
        selected={value === 'en_cours'}
        onSelect={() => onChange('en_cours')}
        label="En cours"
        count={enCoursCount}
        hint={
          overdueCount > 0
            ? overdueCount === 1
              ? '1 échéance dépassée'
              : `${overdueCount} échéances dépassées`
            : undefined
        }
        accent={overdueCount > 0 ? 'danger' : undefined}
      />
      <CategoryTab
        selected={value === 'terminee'}
        onSelect={() => onChange('terminee')}
        label="Terminées"
        count={termineesCount}
      />
    </div>
  );
}

function CategoryTab({
  selected,
  onSelect,
  label,
  count,
  hint,
  accent,
}: {
  selected: boolean;
  onSelect: () => void;
  label: string;
  count: number;
  hint?: string;
  accent?: 'danger';
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      title={hint}
      onClick={onSelect}
      className={`flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-[10px] px-3.5 text-sm transition-colors sm:px-4 ${
        selected
          ? 'bg-[var(--status-success-subtle)] font-medium text-[var(--text-brand)]'
          : 'text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] hover:text-[var(--text-primary)]'
      }`}
    >
      <span>{label}</span>
      <span
        className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-medium tabular-nums ${
          selected
            ? accent === 'danger'
              ? 'bg-[var(--status-error-subtle)] text-[var(--status-error)]'
              : 'bg-[var(--background-elevated)] text-[var(--text-brand)]'
            : accent === 'danger'
              ? 'bg-[var(--status-error-subtle)] text-[var(--status-error)]'
              : 'bg-[var(--background-subtle)] text-[var(--text-tertiary)]'
        }`}
      >
        {count}
      </span>
    </button>
  );
}
