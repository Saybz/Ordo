'use client';

import { useState } from 'react';
import type { DocumentSummary } from '@ordo/shared-types';
import { useRefreshShellBadge } from '@/components/shell/app-shell';
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast-provider';
import { restoreDocument } from '@/lib/api/corbeille';
import { deleteDocument } from '@/lib/api/documents';
import { tapHaptic, warnHaptic } from '@/lib/haptic';

const btnSecondary =
  'rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]';

type DeleteDocumentDialogProps = {
  doc: Pick<DocumentSummary, 'id' | 'title'>;
  onClose: () => void;
  /** Après la mise en Corbeille : recharger la liste, ou quitter le détail. */
  onDeleted: () => void | Promise<void>;
  /** Après « Annuler » dans le bandeau : peut tourner alors que l'écran d'origine a disparu. */
  onRestored: () => void | Promise<void>;
};

/** Confirmation, puis bandeau « Annuler » qui restaure depuis la Corbeille. */
export function DeleteDocumentDialog({
  doc,
  onClose,
  onDeleted,
  onRestored,
}: DeleteDocumentDialogProps) {
  const toast = useToast();
  const refreshBadge = useRefreshShellBadge();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function undo() {
    try {
      await restoreDocument(doc.id);
      tapHaptic();
      refreshBadge();
      await onRestored();
    } catch (err) {
      toast({
        message: err instanceof Error ? err.message : 'Restauration impossible',
      });
    }
  }

  async function confirm() {
    setPending(true);
    setError(null);
    try {
      await deleteDocument(doc.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
      setPending(false);
      return;
    }
    warnHaptic();
    onClose();
    refreshBadge();
    toast({
      message: `« ${doc.title} » mis en Corbeille`,
      action: { label: 'Annuler', onSelect: undo },
    });
    await onDeleted();
  }

  return (
    <Modal open title="Supprimer le document" onClose={onClose}>
      <div className="space-y-4">
        <p className="text-sm text-[var(--text-secondary)]">
          <strong className="text-[var(--text-primary)]">{doc.title}</strong>{' '}
          part en Corbeille. Vous pourrez le restaurer pendant 30 jours.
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
            className="rounded-xl bg-[var(--status-error)] px-4 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
            disabled={pending}
            autoFocus
          >
            {pending ? 'Suppression…' : 'Supprimer'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
