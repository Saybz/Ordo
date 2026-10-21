'use client';

import { useCallback, useMemo, useState } from 'react';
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
  /** Après un ajout réussi : détail à jour. */
  onAdded: (documentId: string) => void | Promise<void>;
};

const btnSecondary =
  'cursor-pointer rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]';

function fold(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** Depuis la page Démarche : cherche par titre et ajoute un Document à la fois. */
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
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [justAdded, setJustAdded] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    setDocuments(null);
    setQuery('');
    setError(null);
    setJustAdded(new Set());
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

  async function add(document: DocumentSummary) {
    if (linkedIds.has(document.id) || justAdded.has(document.id)) return;
    setPendingId(document.id);
    setError(null);
    try {
      await addDemarcheDocument(demarcheId, document.id);
      setJustAdded((prev) => new Set(prev).add(document.id));
      await onAdded(document.id);
      toast({
        message: `« ${document.title} » ajouté à ${demarcheName}`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ajout impossible');
    } finally {
      setPendingId(null);
    }
  }

  return (
    <Modal open={open} title="Ajouter des documents" onClose={onClose}>
      <label className="block text-sm text-[var(--text-secondary)]">
        Titre du document
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="mt-2 w-full rounded-xl border border-[var(--border-default)] bg-[var(--background-subtle)] px-4 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--text-brand)]"
          autoComplete="off"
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
          <ul className="flex flex-col gap-1">
            {choices.map((document) => {
              const present =
                linkedIds.has(document.id) || justAdded.has(document.id);
              return (
                <li key={document.id}>
                  <button
                    type="button"
                    disabled={present || pendingId === document.id}
                    onClick={() => void add(document)}
                    className={`flex min-h-10 w-full items-center justify-between gap-2 rounded-xl px-3 text-left text-sm ${
                      present
                        ? 'cursor-default text-[var(--text-tertiary)]'
                        : 'cursor-pointer text-[var(--text-primary)] hover:bg-[var(--background-subtle)]'
                    } disabled:opacity-100`}
                  >
                    <span className="min-w-0 truncate">{document.title}</span>
                    {present ? (
                      <span className="shrink-0 text-xs">Déjà présent</span>
                    ) : pendingId === document.id ? (
                      <span className="shrink-0 text-xs text-[var(--text-tertiary)]">
                        Ajout…
                      </span>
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
      <div className="mt-4 flex justify-end border-t border-[var(--border-default)] pt-4">
        <button type="button" className={btnSecondary} onClick={onClose}>
          Annuler
        </button>
      </div>
    </Modal>
  );
}
