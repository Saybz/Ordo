'use client';

import { useCallback, useMemo, useState } from 'react';
import type { DocumentSummary } from '@ordo/shared-types';
import { Modal } from '@/components/ui/modal';
import { listAvecNotice } from '@/lib/api/documents';
import { useWhen } from '@/lib/use-when';
import { OrdoLoader } from '@/components/ui/ordo-loader';

type ComparePickerProps = {
  open: boolean;
  excludeId: string;
  onClose: () => void;
  onPick: (documentId: string) => void;
};

/** Choisit le second Document par son titre, parmi les prêts déjà décrits. */
export function ComparePicker({
  open,
  excludeId,
  onClose,
  onPick,
}: ComparePickerProps) {
  const [documents, setDocuments] = useState<DocumentSummary[] | null>(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setDocuments(null);
    setError(null);
    setQuery('');
    try {
      setDocuments(await listAvecNotice());
    } catch {
      setError('Impossible de charger les documents.');
    }
  }, []);

  useWhen(open, load);

  const folded = fold(query.trim());
  const choices = useMemo(() => {
    return (documents ?? []).filter((document) => {
      if (document.id === excludeId) return false;
      if (!folded) return true;
      return fold(document.title).includes(folded);
    });
  }, [documents, excludeId, folded]);

  return (
    <Modal open={open} title="Comparer avec…" onClose={onClose}>
      <label className="block text-sm text-[var(--text-secondary)]">
        Titre du document
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="mt-2 w-full rounded-xl border border-[var(--border-default)] bg-[var(--background-subtle)] px-4 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--text-brand)]"
        />
      </label>
      <div className="mt-4 max-h-64 overflow-auto">
        {error ? (
          <p className="text-sm text-[var(--status-error)]" role="alert">
            {error}
          </p>
        ) : documents === null ? (
          <div className="flex justify-center py-4">
            <OrdoLoader size="sm" />
          </div>
        ) : choices.length === 0 ? (
          <p className="text-sm text-[var(--text-tertiary)]">
            {documents.some((document) => document.id !== excludeId)
              ? 'Aucun document.'
              : 'Aucun autre document décrit.'}
          </p>
        ) : (
          <ul className="flex flex-col gap-1">
            {choices.map((document) => (
              <li key={document.id}>
                <button
                  type="button"
                  onClick={() => onPick(document.id)}
                  className="flex min-h-10 w-full cursor-pointer items-center rounded-xl px-3 text-left text-sm text-[var(--text-primary)] hover:bg-[var(--background-subtle)]"
                >
                  <span className="truncate">{document.title}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="mt-4 flex justify-end border-t border-[var(--border-default)] pt-4">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-10 cursor-pointer items-center rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]"
        >
          Annuler
        </button>
      </div>
    </Modal>
  );
}

function fold(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}
