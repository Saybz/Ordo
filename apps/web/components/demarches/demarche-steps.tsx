'use client';

import { useState, type FormEvent } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import type { DemarcheStep } from '@ordo/shared-types';
import { demarcheStepLimit } from '@ordo/shared-types';

const inputClass =
  'h-9 w-full rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 text-sm outline-none focus:border-[var(--text-brand)]';

type DemarcheStepsProps = {
  steps: DemarcheStep[];
  pending: boolean;
  error: string | null;
  onAdd: (label: string) => Promise<void>;
  onToggle: (stepId: string, done: boolean) => Promise<void>;
  onRemove: (stepId: string) => Promise<void>;
};

/**
 * File courte d'étapes : cocher avance la « prochaine action ».
 * Pas de dates ni de sous-tâches — objectif, pas todo app.
 */
export function DemarcheSteps({
  steps,
  pending,
  error,
  onAdd,
  onToggle,
  onRemove,
}: DemarcheStepsProps) {
  const [draft, setDraft] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  /** Mobile : seules la prochaine + ce toggle ; lg+ affiche toute la file. */
  const [showRestMobile, setShowRestMobile] = useState(false);
  const atLimit = steps.length >= demarcheStepLimit;
  const open = steps.filter((s) => s.doneAt == null);
  const done = steps.filter((s) => s.doneAt != null);
  const restOpenCount = Math.max(0, open.length - 1);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    const label = draft.trim();
    if (!label || pending || atLimit) return;
    setDraft('');
    await onAdd(label);
  }

  async function toggle(step: DemarcheStep) {
    if (pending || busyId) return;
    setBusyId(step.id);
    try {
      await onToggle(step.id, step.doneAt == null);
    } finally {
      setBusyId(null);
    }
  }

  async function remove(stepId: string) {
    if (pending || busyId) return;
    setBusyId(stepId);
    try {
      await onRemove(stepId);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="min-w-0">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-medium tracking-wide text-[var(--text-tertiary)] uppercase">
          Étapes
        </h2>
        <span className="text-xs tabular-nums text-[var(--text-tertiary)]">
          {steps.length === 0
            ? `0 / ${demarcheStepLimit}`
            : open.length === 0
              ? `${done.length} / ${steps.length} · terminé`
              : `${done.length} / ${steps.length}`}
        </span>
      </div>

      {open.length === 0 && done.length === 0 ? (
        <p className="mb-3 text-sm text-[var(--text-secondary)]">
          Découpez l’objectif en gestes courts. La première non cochée apparaît
          sur l’accueil et la liste.
        </p>
      ) : null}

      {open.length > 0 ? (
        <ul className="mb-3 flex flex-col gap-1.5">
          {open.map((step, index) => (
            <StepRow
              key={step.id}
              step={step}
              current={index === 0}
              busy={busyId === step.id}
              disabled={pending || busyId != null}
              className={
                index > 0 && !showRestMobile ? 'max-lg:hidden' : undefined
              }
              onToggle={() => void toggle(step)}
              onRemove={() => void remove(step.id)}
            />
          ))}
        </ul>
      ) : null}

      {restOpenCount > 0 ? (
        <button
          type="button"
          className="mb-3 cursor-pointer text-xs font-medium text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] lg:hidden"
          aria-expanded={showRestMobile}
          onClick={() => setShowRestMobile((v) => !v)}
        >
          {showRestMobile
            ? 'Masquer les autres'
            : restOpenCount === 1
              ? 'Voir l’autre étape'
              : `Voir les ${restOpenCount} autres`}
        </button>
      ) : null}

      {done.length > 0 ? (
        <details className="mb-3">
          <summary className="cursor-pointer text-xs font-medium text-[var(--text-tertiary)]">
            Faites · {done.length}
          </summary>
          <ul className="mt-2 flex flex-col gap-1.5">
            {done.map((step) => (
              <StepRow
                key={step.id}
                step={step}
                current={false}
                busy={busyId === step.id}
                disabled={pending || busyId != null}
                onToggle={() => void toggle(step)}
                onRemove={() => void remove(step.id)}
              />
            ))}
          </ul>
        </details>
      ) : null}

      {atLimit ? (
        <p className="text-xs text-[var(--text-tertiary)]">
          Maximum {demarcheStepLimit} étapes — terminez ou retirez-en pour en
          ajouter.
        </p>
      ) : (
        <form
          onSubmit={(e) => void handleAdd(e)}
          className="flex items-center gap-2"
        >
          <input
            className={`${inputClass} min-w-0 flex-1`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Nouvelle étape…"
            maxLength={200}
            disabled={pending}
            autoComplete="off"
          />
          <button
            type="submit"
            disabled={pending || draft.trim().length === 0}
            className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[var(--action-primary)] px-2.5 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
            Ajouter
          </button>
        </form>
      )}

      {error ? (
        <p className="mt-2 text-sm text-[var(--status-error)]" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}

function StepRow({
  step,
  current,
  busy,
  disabled,
  className,
  onToggle,
  onRemove,
}: {
  step: DemarcheStep;
  current: boolean;
  busy: boolean;
  disabled: boolean;
  className?: string;
  onToggle: () => void;
  onRemove: () => void;
}) {
  const done = step.doneAt != null;
  return (
    <li
      className={`flex items-start gap-2 rounded-xl border px-3 py-2 ${
        current && !done
          ? 'border-[var(--text-brand)]/35 bg-[var(--status-success-subtle)]'
          : 'border-[var(--border-default)] bg-[var(--background-elevated)]'
      }${className ? ` ${className}` : ''}`}
    >
      <button
        type="button"
        aria-pressed={done}
        aria-label={done ? 'Marquer à faire' : 'Marquer faite'}
        disabled={disabled}
        onClick={onToggle}
        className={`mt-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-md border ${
          done
            ? 'border-[var(--text-brand)] bg-[var(--text-brand)] text-[var(--text-on-brand)]'
            : 'border-[var(--border-default)] bg-[var(--background-subtle)]'
        } disabled:cursor-not-allowed disabled:opacity-60`}
      >
        {done || busy ? (
          <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden />
        ) : null}
      </button>
      <span
        className={`min-w-0 flex-1 text-sm ${
          done
            ? 'text-[var(--text-tertiary)] line-through'
            : current
              ? 'font-medium text-[var(--text-primary)]'
              : 'text-[var(--text-primary)]'
        }`}
      >
        {step.label}
        {current && !done ? (
          <span className="mt-0.5 block text-xs font-normal text-[var(--text-tertiary)]">
            Ensuite
          </span>
        ) : null}
      </span>
      <button
        type="button"
        aria-label="Retirer l’étape"
        disabled={disabled}
        onClick={onRemove}
        className="shrink-0 cursor-pointer rounded-lg p-1.5 text-[var(--text-tertiary)] hover:bg-[var(--background-subtle)] hover:text-[var(--status-error)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
      </button>
    </li>
  );
}
