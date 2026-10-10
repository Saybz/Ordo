'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { Copy, FolderInput, Trash2 } from 'lucide-react';
import type { DocumentSummary, FolderSummary } from '@ordo/shared-types';
import { DeleteDocumentDialog } from '@/components/documents/delete-document-dialog';
import { Modal } from '@/components/ui/modal';
import { RowMenu } from '@/components/ui/row-menu';
import { copyDocument, updateDocument } from '@/lib/api/documents';
import { buildFolderPathOptions } from '@/lib/folders-tree';

type Mode = 'move' | 'copy';

const ROOT_VALUE = '';

const menuIconClass = 'h-4 w-4 shrink-0';

const inputClass =
  'w-full rounded-xl border border-[var(--border-default)] bg-[var(--background-subtle)] px-4 py-2.5 text-sm outline-none focus:border-[var(--text-brand)]';

const btnPrimary =
  'rounded-xl bg-[var(--action-primary)] px-4 py-2.5 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:opacity-60';

const btnSecondary =
  'rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]';

const copy: Record<
  Mode,
  { title: string; submit: string; pending: string; hint: string }
> = {
  move: {
    title: 'Déplacer le document',
    submit: 'Déplacer',
    pending: 'Déplacement…',
    hint: 'Le document quitte son emplacement actuel.',
  },
  copy: {
    title: 'Copier le document',
    submit: 'Copier',
    pending: 'Copie…',
    hint: 'Crée un document distinct, sans favori ni alertes. L’original ne change pas.',
  },
};

type DocumentRowActionsProps = {
  doc: DocumentSummary;
  folders: FolderSummary[];
  /** Recharge la liste après un déplacement, une copie, une suppression ou son annulation. */
  onChanged: () => void | Promise<void>;
};

/** Menu ⋮ d'un Document : déplacer / copier (un seul emplacement, ADR 004) et mettre en Corbeille. */
export function DocumentRowActions({
  doc,
  folders,
  onChanged,
}: DocumentRowActionsProps) {
  const [mode, setMode] = useState<Mode | null>(null);
  const [deleting, setDeleting] = useState(false);

  return (
    <>
      <RowMenu
        label={`Actions pour ${doc.title}`}
        items={[
          {
            label: 'Déplacer vers…',
            icon: <FolderInput className={menuIconClass} aria-hidden />,
            onSelect: () => setMode('move'),
          },
          {
            label: 'Copier vers…',
            icon: <Copy className={menuIconClass} aria-hidden />,
            onSelect: () => setMode('copy'),
          },
          {
            label: 'Supprimer',
            icon: <Trash2 className={menuIconClass} aria-hidden />,
            onSelect: () => setDeleting(true),
            tone: 'danger',
          },
        ]}
      />
      {mode ? (
        <DocumentLocationDialog
          mode={mode}
          doc={doc}
          folders={folders}
          onClose={() => setMode(null)}
          onDone={onChanged}
        />
      ) : null}
      {deleting ? (
        <DeleteDocumentDialog
          doc={doc}
          onClose={() => setDeleting(false)}
          onDeleted={onChanged}
          onRestored={onChanged}
        />
      ) : null}
    </>
  );
}

function DocumentLocationDialog({
  mode,
  doc,
  folders,
  onClose,
  onDone,
}: {
  mode: Mode;
  doc: DocumentSummary;
  folders: FolderSummary[];
  onClose: () => void;
  onDone: () => void | Promise<void>;
}) {
  const options = useMemo(() => buildFolderPathOptions(folders), [folders]);
  const [target, setTarget] = useState<string>(doc.folderId ?? ROOT_VALUE);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const labels = copy[mode];
  const current = doc.folderId ?? ROOT_VALUE;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const folderId = target === ROOT_VALUE ? null : target;
    if (mode === 'move' && target === current) {
      onClose();
      return;
    }
    setPending(true);
    setError(null);
    try {
      if (mode === 'move') {
        await updateDocument(doc.id, { folderId });
      } else {
        await copyDocument(doc.id, { folderId });
      }
      onClose();
      await onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal open title={labels.title} onClose={onClose}>
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <p className="truncate text-sm font-medium text-[var(--text-primary)]">
          {doc.title}
        </p>
        <label className="block text-sm text-[var(--text-secondary)]">
          Vers
          <select
            className={`${inputClass} mt-1.5`}
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            autoFocus
          >
            <option value={ROOT_VALUE}>
              Mes documents (racine)
              {mode === 'move' && current === ROOT_VALUE ? ' — actuel' : ''}
            </option>
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
                {mode === 'move' && current === o.id ? ' — actuel' : ''}
              </option>
            ))}
          </select>
        </label>
        <p className="text-xs text-[var(--text-tertiary)]">{labels.hint}</p>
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
            {pending ? labels.pending : labels.submit}
          </button>
        </div>
      </form>
    </Modal>
  );
}
