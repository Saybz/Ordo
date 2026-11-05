'use client';

import { useState, type FormEvent } from 'react';
import type { FolderSummary } from '@ordo/shared-types';
import { FolderPicker } from '@/components/folders/folder-picker';
import { Modal } from '@/components/ui/modal';
import { collectDescendantIds } from '@/lib/folders-tree';
import { warnHaptic } from '@/lib/haptic';

const inputClass =
  'w-full rounded-xl border border-[var(--border-default)] bg-[var(--background-subtle)] px-4 py-2.5 text-sm outline-none focus:border-[var(--text-brand)]';

const btnPrimary =
  'rounded-xl bg-[var(--action-primary)] px-4 py-2.5 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:opacity-60';

const btnSecondary =
  'rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]';

type FolderNameDialogProps = {
  open: boolean;
  title: string;
  initialName?: string;
  submitLabel: string;
  onClose: () => void;
  onSubmit: (name: string) => Promise<void>;
};

function FolderNameDialogBody({
  title,
  initialName = '',
  submitLabel,
  onClose,
  onSubmit,
}: Omit<FolderNameDialogProps, 'open'>) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Le nom est requis.');
      return;
    }
    setPending(true);
    setError(null);
    try {
      await onSubmit(trimmed);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal open title={title} onClose={onClose}>
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <label className="block text-sm text-[var(--text-secondary)]">
          Nom du dossier
          <input
            className={`${inputClass} mt-1.5`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
            maxLength={200}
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
            {pending ? 'Enregistrement…' : submitLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function FolderNameDialog({ open, ...rest }: FolderNameDialogProps) {
  if (!open) return null;
  return <FolderNameDialogBody {...rest} />;
}

type MoveFolderDialogProps = {
  open: boolean;
  folderId: string;
  currentParentId: string | null;
  allFolders: FolderSummary[];
  onClose: () => void;
  onSubmit: (parentId: string | null) => Promise<void>;
};

function MoveFolderDialogBody({
  folderId,
  currentParentId,
  allFolders,
  onClose,
  onSubmit,
}: Omit<MoveFolderDialogProps, 'open'>) {
  const [parentId, setParentId] = useState<string | null>(currentParentId);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const blocked = collectDescendantIds(allFolders, folderId);
  const samePlace = parentId === currentParentId;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (samePlace) {
      onClose();
      return;
    }
    setPending(true);
    setError(null);
    try {
      await onSubmit(parentId);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal open title="Déplacer le dossier" onClose={onClose}>
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <p className="text-sm text-[var(--text-secondary)]">
          Choisissez le dossier parent. Vous ne pouvez pas le déplacer dans
          lui-même ni dans un de ses sous-dossiers.
        </p>
        <FolderPicker
          folders={allFolders}
          value={parentId}
          onChange={setParentId}
          blockedIds={blocked}
          currentId={currentParentId}
          markCurrent
        />
        {error ? (
          <p className="text-sm text-[var(--status-error)]" role="alert">
            {error}
          </p>
        ) : null}
        <div className="sticky bottom-0 -mx-5 flex justify-end gap-2 border-t border-[var(--border-default)] bg-[var(--background-elevated)] px-5 pt-3 pb-1 sm:-mx-6 sm:px-6">
          <button type="button" className={btnSecondary} onClick={onClose}>
            Annuler
          </button>
          <button
            type="submit"
            className={btnPrimary}
            disabled={pending || samePlace}
          >
            {pending ? 'Déplacement…' : 'Déplacer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function MoveFolderDialog({ open, ...rest }: MoveFolderDialogProps) {
  if (!open) return null;
  return <MoveFolderDialogBody {...rest} />;
}

type DeleteFolderDialogProps = {
  open: boolean;
  folderName: string;
  onClose: () => void;
  onConfirm: () => Promise<void>;
};

function DeleteFolderDialogBody({
  folderName,
  onClose,
  onConfirm,
}: Omit<DeleteFolderDialogProps, 'open'>) {
  const [confirmText, setConfirmText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (confirmText !== folderName) {
      setError('Saisissez le nom exact du dossier pour confirmer.');
      return;
    }
    setPending(true);
    setError(null);
    try {
      await onConfirm();
      warnHaptic();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal open title="Supprimer le dossier" onClose={onClose}>
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <p className="text-sm text-[var(--text-secondary)]">
          Les sous-dossiers seront supprimés. Tous les documents de ce dossier
          et de ses sous-dossiers iront en Corbeille pendant 30 jours ; les
          dossiers, eux, ne se restaurent pas.
        </p>
        <label className="block text-sm text-[var(--text-secondary)]">
          Tapez{' '}
          <strong className="text-[var(--text-primary)]">{folderName}</strong>{' '}
          pour confirmer
          <input
            className={`${inputClass} mt-1.5`}
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            autoComplete="off"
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
          <button
            type="submit"
            className="rounded-xl bg-[var(--status-error)] px-4 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
            disabled={pending}
          >
            {pending ? 'Suppression…' : 'Supprimer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function DeleteFolderDialog({ open, ...rest }: DeleteFolderDialogProps) {
  if (!open) return null;
  return <DeleteFolderDialogBody {...rest} />;
}
