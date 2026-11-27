'use client';

import { useCallback, useMemo, useState, type FormEvent } from 'react';
import type { DocumentSummary, FolderSummary } from '@ordo/shared-types';
import {
  FolderPicker,
  type FolderCreateMode,
} from '@/components/folders/folder-picker';
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast-provider';
import { copyDocument, updateDocument } from '@/lib/api/documents';
import { createFolder } from '@/lib/api/folders';
import { documentLocationLabel } from '@/lib/folders-tree';
import { tapHaptic, warnHaptic } from '@/lib/haptic';

const btnPrimary =
  'rounded-xl bg-[var(--action-primary)] px-4 py-2.5 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:opacity-60';

const btnSecondary =
  'rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]';

type Mode = 'move' | 'copy';

/** Déplacer / copier N Documents vers un Folder (boucle client). */
export function LibraryBulkLocationDialog({
  mode,
  docs,
  folders,
  onClose,
  onDone,
}: {
  mode: Mode;
  docs: DocumentSummary[];
  folders: FolderSummary[];
  onClose: () => void;
  onDone: () => void | Promise<void>;
}) {
  const toast = useToast();
  const [created, setCreated] = useState<FolderSummary[]>([]);
  const known = useMemo(() => [...folders, ...created], [folders, created]);
  const [target, setTarget] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [createMode, setCreateMode] = useState<FolderCreateMode | null>(null);
  const n = docs.length;
  const title =
    mode === 'move'
      ? n === 1
        ? 'Déplacer le document'
        : `Déplacer ${n} documents`
      : n === 1
        ? 'Copier le document'
        : `Copier ${n} documents`;

  const handleCreateFolder = useCallback(
    async (name: string, parentId: string | null) => {
      setPending(true);
      setError(null);
      try {
        const folder = await createFolder({ name, parentId });
        setCreated((prev) => [...prev, folder]);
        setTarget(folder.id);
      } catch (err) {
        throw err instanceof Error
          ? err
          : new Error('Impossible de créer le dossier');
      } finally {
        setPending(false);
      }
    },
    [],
  );

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (docs.length === 0) return;
    setPending(true);
    setError(null);
    let ok = 0;
    let fail = 0;
    try {
      for (const doc of docs) {
        try {
          if (mode === 'move') {
            if (doc.folderId === target) {
              ok += 1;
              continue;
            }
            await updateDocument(doc.id, { folderId: target });
          } else {
            await copyDocument(doc.id, { folderId: target });
          }
          ok += 1;
        } catch {
          fail += 1;
        }
      }
      const place = documentLocationLabel(known, target);
      if (ok > 0) tapHaptic();
      if (fail > 0) warnHaptic();
      if (fail === 0) {
        toast({
          message:
            mode === 'move'
              ? ok === 1
                ? `Déplacé vers ${place}`
                : `${ok} déplacés vers ${place}`
              : ok === 1
                ? `Copié vers ${place}`
                : `${ok} copiés vers ${place}`,
        });
        onClose();
        await onDone();
      } else {
        setError(
          `${ok} réussis, ${fail} en échec. Réessayez ou vérifiez les documents.`,
        );
        toast({
          message: `${fail} document${fail > 1 ? 's' : ''} n’ont pas pu être ${mode === 'move' ? 'déplacés' : 'copiés'}.`,
        });
        await onDone();
      }
    } finally {
      setPending(false);
    }
  }

  const pickerCreating = createMode != null;
  const actions = createMode ? (
    <>
      <button
        type="button"
        className={btnSecondary}
        onClick={createMode.exit}
        disabled={createMode.pending}
      >
        Retour
      </button>
      <button
        type="button"
        className={btnPrimary}
        disabled={!createMode.canSubmit || createMode.pending}
        onClick={createMode.submit}
      >
        {createMode.pending ? 'Création…' : 'Créer'}
      </button>
    </>
  ) : (
    <>
      <button type="button" className={btnSecondary} onClick={onClose}>
        Annuler
      </button>
      <button
        type="submit"
        form="ordo-library-bulk-location"
        className={btnPrimary}
        disabled={pending || docs.length === 0}
      >
        {pending
          ? mode === 'move'
            ? 'Déplacement…'
            : 'Copie…'
          : mode === 'move'
            ? 'Déplacer'
            : 'Copier'}
      </button>
    </>
  );

  return (
    <Modal open title={title} onClose={onClose} footer={actions}>
      <form
        id="ordo-library-bulk-location"
        onSubmit={(e) => void handleSubmit(e)}
      >
        <div className="flex flex-col gap-3">
          <p className="text-sm text-[var(--text-secondary)]">
            {n === 1 ? docs[0]?.title : `${n} documents sélectionnés`}
          </p>
          <FolderPicker
            folders={known}
            value={target}
            onChange={setTarget}
            markCurrent={false}
            onCreateFolder={handleCreateFolder}
            createPending={pending && pickerCreating}
            onCreateModeChange={setCreateMode}
          />
          {pickerCreating ? null : (
            <p className="text-xs text-[var(--text-tertiary)]">
              {mode === 'move'
                ? 'Tous les documents iront dans le dossier affiché.'
                : 'Chaque copie est un nouveau Document (sans favori ni alertes).'}
            </p>
          )}
          {error ? (
            <p className="text-sm text-[var(--status-error)]" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      </form>
    </Modal>
  );
}
