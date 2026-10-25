'use client';

import { useCallback, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import type { DocumentSummary } from '@ordo/shared-types';
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast-provider';
import { addDemarcheDocument } from '@/lib/api/demarches';
import { listDocuments } from '@/lib/api/documents';
import { useWhen } from '@/lib/use-when';
import { OrdoLoader } from '@/components/ui/ordo-loader';

type AddDocumentsToDemarchePickerProps = {
  open: boolean;
  demarcheId: string;
  demarcheName: string;
  /** Ids déjà liés (hors Corbeille). */
  linkedIds: ReadonlySet<string>;
  onClose: () => void;
  /** Après validation réussie : recharger le détail. */
  onAdded: () => void | Promise<void>;
};

const btnPrimary =
  'cursor-pointer rounded-xl bg-[var(--action-primary)] px-4 py-2.5 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60';

const btnSecondary =
  'cursor-pointer rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] disabled:cursor-not-allowed disabled:opacity-60';

function fold(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** Depuis la page Démarche : coche plusieurs Documents, puis valide l’ajout. */
export function AddDocumentsToDemarchePicker({
  open,
  demarcheId,
  demarcheName,
  linkedIds,
  onClose,
  onAdded,
}: AddDocumentsToDemarchePickerProps) {
  const toast = useToast();
  const [documents, setDocuments] = useState<DocumentSummary[] | null>(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, setPending] = useState(false);

  const load = useCallback(async () => {
    setDocuments(null);
    setQuery('');
    setError(null);
    setSelected(new Set());
    setPending(false);
    try {
      setDocuments(await listDocuments());
    } catch {
      setError('Impossible de charger les documents.');
      setDocuments([]);
    }
  }, []);

  useWhen(open, load);

  const folded = fold(query.trim());
  const choices = useMemo(() => {
    return (documents ?? []).filter((document) => {
      if (!folded) return true;
      return fold(document.title).includes(folded);
    });
  }, [documents, folded]);

  function toggle(documentId: string) {
    if (linkedIds.has(documentId) || pending) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(documentId)) next.delete(documentId);
      else next.add(documentId);
      return next;
    });
  }

  async function confirm() {
    if (selected.size === 0 || pending) return;
    const ids = [...selected];
    setPending(true);
    setError(null);
    try {
      for (const id of ids) {
        await addDemarcheDocument(demarcheId, id);
      }
      await onAdded();
      toast({
        message:
          ids.length === 1
            ? `1 document ajouté à ${demarcheName}`
            : `${ids.length} documents ajoutés à ${demarcheName}`,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ajout impossible');
      await onAdded();
    } finally {
      setPending(false);
    }
  }

  const confirmLabel =
    selected.size === 0
      ? 'Ajouter'
      : selected.size === 1
        ? 'Ajouter 1 document'
        : `Ajouter ${selected.size} documents`;

  return (
    <Modal open={open} title="Ajouter des documents" onClose={onClose}>
      <label className="block text-sm text-[var(--text-secondary)]">
        Titre du document
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="mt-2 w-full rounded-xl border border-[var(--border-default)] bg-[var(--background-subtle)] px-4 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--text-brand)]"
          autoComplete="off"
          disabled={pending}
        />
      </label>
      <div className="mt-4 max-h-64 overflow-auto">
        {error && documents === null ? (
          <p className="text-sm text-[var(--status-error)]" role="alert">
            {error}
          </p>
        ) : documents === null ? (
          <div className="flex justify-center py-4">
            <OrdoLoader size="sm" />
          </div>
        ) : choices.length === 0 ? (
          <p className="text-sm text-[var(--text-tertiary)]">Aucun document.</p>
        ) : (
          <ul
            className="flex flex-col gap-1"
            role="listbox"
            aria-multiselectable
          >
            {choices.map((document) => {
              const present = linkedIds.has(document.id);
              const checked = selected.has(document.id);
              return (
                <li key={document.id} role="option" aria-selected={checked}>
                  <button
                    type="button"
                    disabled={present || pending}
                    onClick={() => toggle(document.id)}
                    className={`flex min-h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-sm ${
                      present
                        ? 'cursor-default text-[var(--text-tertiary)]'
                        : checked
                          ? 'cursor-pointer bg-[var(--background-subtle)] text-[var(--text-primary)]'
                          : 'cursor-pointer text-[var(--text-primary)] hover:bg-[var(--background-subtle)]'
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        present
                          ? 'border-[var(--border-default)] bg-[var(--background-subtle)]'
                          : checked
                            ? 'border-[var(--action-primary)] bg-[var(--action-primary)] text-[var(--text-on-brand)]'
                            : 'border-[var(--border-default)] bg-[var(--background-elevated)]'
                      }`}
                      aria-hidden
                    >
                      {present || checked ? (
                        <Check className="h-3 w-3" strokeWidth={2.5} />
                      ) : null}
                    </span>
                    <span className="min-w-0 flex-1 truncate">
                      {document.title}
                    </span>
                    {present ? (
                      <span className="shrink-0 text-xs">Déjà présent</span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {error && documents !== null ? (
        <p className="mt-3 text-sm text-[var(--status-error)]" role="alert">
          {error}
        </p>
      ) : null}
      <div className="mt-4 flex justify-end gap-2 border-t border-[var(--border-default)] pt-4">
        <button
          type="button"
          className={btnSecondary}
          onClick={onClose}
          disabled={pending}
        >
          Annuler
        </button>
        <button
          type="button"
          className={btnPrimary}
          disabled={selected.size === 0 || pending || documents === null}
          onClick={() => void confirm()}
        >
          {pending ? 'Ajout…' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
