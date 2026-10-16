'use client';

import { useState, type FormEvent } from 'react';
import { Modal } from '@/components/ui/modal';

const inputClass =
  'w-full rounded-xl border border-[var(--border-default)] bg-[var(--background-subtle)] px-4 py-2.5 text-sm outline-none focus:border-[var(--text-brand)]';

const btnPrimary =
  'cursor-pointer rounded-xl bg-[var(--action-primary)] px-4 py-2.5 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60';

const btnSecondary =
  'cursor-pointer rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]';

type CreateDemarcheDialogProps = {
  open: boolean;
  onClose: () => void;
  onConfirm: (name: string) => Promise<void>;
};

function CreateDemarcheDialogBody({
  onClose,
  onConfirm,
}: Omit<CreateDemarcheDialogProps, 'open'>) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      setError('Le nom est obligatoire.');
      return;
    }
    setPending(true);
    setError(null);
    try {
      await onConfirm(trimmed);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal open title="Nouvelle démarche" onClose={onClose}>
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <label className="block text-sm text-[var(--text-secondary)]">
          Nom
          <input
            className={`${inputClass} mt-1.5`}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="ex. Déclarer les impôts 2026"
            autoComplete="off"
            maxLength={200}
            autoFocus
          />
        </label>
        {error ? (
          <p className="text-sm text-[var(--status-error)]" role="alert">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className={btnSecondary} onClick={onClose}>
            Annuler
          </button>
          <button type="submit" className={btnPrimary} disabled={pending}>
            {pending ? 'Création…' : 'Créer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function CreateDemarcheDialog({
  open,
  ...rest
}: CreateDemarcheDialogProps) {
  if (!open) return null;
  return <CreateDemarcheDialogBody {...rest} />;
}

type RenameDemarcheDialogProps = {
  open: boolean;
  name: string;
  onClose: () => void;
  onConfirm: (name: string) => Promise<void>;
};

function RenameDemarcheDialogBody({
  name,
  onClose,
  onConfirm,
}: Omit<RenameDemarcheDialogProps, 'open'>) {
  const [value, setValue] = useState(name);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      setError('Le nom est obligatoire.');
      return;
    }
    setPending(true);
    setError(null);
    try {
      await onConfirm(trimmed);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal open title="Renommer la démarche" onClose={onClose}>
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <label className="block text-sm text-[var(--text-secondary)]">
          Nom
          <input
            className={`${inputClass} mt-1.5`}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            autoComplete="off"
            maxLength={200}
            autoFocus
          />
        </label>
        {error ? (
          <p className="text-sm text-[var(--status-error)]" role="alert">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className={btnSecondary} onClick={onClose}>
            Annuler
          </button>
          <button type="submit" className={btnPrimary} disabled={pending}>
            {pending ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function RenameDemarcheDialog({
  open,
  ...rest
}: RenameDemarcheDialogProps) {
  if (!open) return null;
  return <RenameDemarcheDialogBody {...rest} />;
}

type DueOnDemarcheDialogProps = {
  open: boolean;
  dueOn: string | null;
  onClose: () => void;
  onConfirm: (dueOn: string | null) => Promise<void>;
};

function DueOnDemarcheDialogBody({
  dueOn,
  onClose,
  onConfirm,
}: Omit<DueOnDemarcheDialogProps, 'open'>) {
  const [value, setValue] = useState(dueOn ?? '');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      await onConfirm(value.trim() === '' ? null : value);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal open title="Date limite" onClose={onClose}>
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <label className="block text-sm text-[var(--text-secondary)]">
          Date limite
          <input
            type="date"
            className={`${inputClass} mt-1.5`}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </label>
        <p className="text-xs text-[var(--text-tertiary)]">
          Laissez vide pour retirer la date. Une date dépassée ne crée pas
          d&apos;alerte.
        </p>
        {error ? (
          <p className="text-sm text-[var(--status-error)]" role="alert">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className={btnSecondary} onClick={onClose}>
            Annuler
          </button>
          <button type="submit" className={btnPrimary} disabled={pending}>
            {pending ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function DueOnDemarcheDialog({
  open,
  ...rest
}: DueOnDemarcheDialogProps) {
  if (!open) return null;
  return <DueOnDemarcheDialogBody {...rest} />;
}

type DeleteDemarcheDialogProps = {
  open: boolean;
  name: string;
  onClose: () => void;
  onConfirm: () => Promise<void>;
};

function DeleteDemarcheDialogBody({
  name,
  onClose,
  onConfirm,
}: Omit<DeleteDemarcheDialogProps, 'open'>) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function confirm() {
    setPending(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
      setPending(false);
    }
  }

  return (
    <Modal open title="Supprimer la démarche" onClose={onClose}>
      <div className="space-y-4">
        <p className="text-sm text-[var(--text-secondary)]">
          <strong className="text-[var(--text-primary)]">{name}</strong> sera
          supprimée. Aucun document n&apos;est touché.
        </p>
        {error ? (
          <p className="text-sm text-[var(--status-error)]" role="alert">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className={btnSecondary} onClick={onClose}>
            Annuler
          </button>
          <button
            type="button"
            onClick={() => void confirm()}
            className="cursor-pointer rounded-xl bg-[var(--status-error)] px-4 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={pending}
          >
            {pending ? 'Suppression…' : 'Supprimer'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function DeleteDemarcheDialog({
  open,
  ...rest
}: DeleteDemarcheDialogProps) {
  if (!open) return null;
  return <DeleteDemarcheDialogBody {...rest} />;
}
