import { useCallback, useEffect, useState } from 'react';
import type { DocumentSearchResult } from '@ordo/shared-types';
import { searchDocuments } from '@/lib/api/documents';
import { serverSearchTerm } from '@/lib/document-search';

const DEBOUNCE_MS = 300;

export type DocumentSearchState =
  | { status: 'idle' }
  | { status: 'loading'; term: string }
  | { status: 'ready'; term: string; results: DocumentSearchResult[] }
  | { status: 'error'; term: string; message: string };

type Settled = Extract<DocumentSearchState, { status: 'ready' | 'error' }>;

/**
 * Recherche serveur sur la saisie, après une courte pause de frappe.
 * Une réponse arrivée après une nouvelle saisie est ignorée.
 */
export function useDocumentSearch(query: string): {
  search: DocumentSearchState;
  refresh: () => void;
} {
  const term = serverSearchTerm(query);
  const [version, setVersion] = useState(0);
  const [settled, setSettled] = useState<{
    key: string;
    state: Settled;
  } | null>(null);
  const key = term == null ? null : `${version}:${term}`;

  useEffect(() => {
    if (term == null || key == null) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchDocuments(term, controller.signal).then(
        (results) =>
          setSettled({ key, state: { status: 'ready', term, results } }),
        (err: unknown) => {
          if (controller.signal.aborted) return;
          setSettled({
            key,
            state: {
              status: 'error',
              term,
              message: err instanceof Error ? err.message : 'Erreur',
            },
          });
        },
      );
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term, key]);

  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  if (term == null) return { search: { status: 'idle' }, refresh };
  if (settled?.key !== key) {
    return { search: { status: 'loading', term }, refresh };
  }
  return { search: settled.state, refresh };
}
