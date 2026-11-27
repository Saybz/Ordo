'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { usePathname } from 'next/navigation';
import type { DocumentSummary } from '@ordo/shared-types';
import type { LibraryDocumentSelection } from '@/components/documents/documents-table';

function isLibraryPath(pathname: string): boolean {
  return (
    pathname === '/documents' ||
    pathname.startsWith('/documents/') ||
    pathname.startsWith('/folders/') ||
    pathname === '/non-lus' ||
    pathname === '/favoris'
  );
}

export type LibrarySelection = {
  active: boolean;
  /** Ids cochés (parcours Mes documents / Folders / Non lus / Favoris). */
  selected: ReadonlySet<string>;
  /** Snapshots pour actions bulk hors de la vue courante. */
  selectedDocs: DocumentSummary[];
  count: number;
  /** Active le mode ; avec `doc`, l’ajoute (sans effacer une sélection déjà ouverte). */
  enter: (doc?: DocumentSummary) => void;
  exit: () => void;
  toggle: (doc: DocumentSummary) => void;
  clear: () => void;
  isSelected: (id: string) => boolean;
  /** Prêt à passer à `DocumentsTable`. */
  tableSelection: LibraryDocumentSelection;
};

const LibrarySelectionContext = createContext<LibrarySelection | null>(null);

/** État global du mode sélection — survit à la navigation racine ↔ dossiers. */
export function LibrarySelectionProvider({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [active, setActive] = useState(false);
  const [items, setItems] = useState<Map<string, DocumentSummary>>(
    () => new Map(),
  );

  const exit = useCallback(() => {
    setActive(false);
    setItems(new Map());
  }, []);

  /** Hors parcours bibliothèque (docs, dossiers, non lus, favoris) : sortie. */
  useEffect(() => {
    if (!active || isLibraryPath(pathname)) return;
    void Promise.resolve().then(() => exit());
  }, [pathname, active, exit]);

  const enter = useCallback((doc?: DocumentSummary) => {
    setActive((wasActive) => {
      if (doc) {
        setItems((prev) => {
          const next = new Map(wasActive ? prev : []);
          next.set(doc.id, doc);
          return next;
        });
      } else if (!wasActive) {
        setItems(new Map());
      }
      return true;
    });
  }, []);

  const toggle = useCallback((doc: DocumentSummary) => {
    setItems((prev) => {
      const next = new Map(prev);
      if (next.has(doc.id)) next.delete(doc.id);
      else next.set(doc.id, doc);
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    setItems(new Map());
  }, []);

  useEffect(() => {
    if (!active) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') exit();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, exit]);

  const selected = useMemo(() => new Set(items.keys()), [items]);
  const selectedDocs = useMemo(() => [...items.values()], [items]);

  const tableSelection = useMemo<LibraryDocumentSelection>(
    () => ({
      active,
      selectedIds: selected,
      onToggle: (doc) => {
        if (!active) enter(doc);
        else toggle(doc);
      },
      onLongPressEnter: (doc) => enter(doc),
    }),
    [active, selected, enter, toggle],
  );

  const value = useMemo<LibrarySelection>(
    () => ({
      active,
      selected,
      selectedDocs,
      count: selectedDocs.length,
      enter,
      exit,
      toggle,
      clear,
      isSelected: (id: string) => selected.has(id),
      tableSelection,
    }),
    [
      active,
      selected,
      selectedDocs,
      enter,
      exit,
      toggle,
      clear,
      tableSelection,
    ],
  );

  return (
    <LibrarySelectionContext.Provider value={value}>
      {children}
    </LibrarySelectionContext.Provider>
  );
}

export function useLibrarySelection(): LibrarySelection {
  const ctx = useContext(LibrarySelectionContext);
  if (!ctx) {
    throw new Error(
      'useLibrarySelection must be used within LibrarySelectionProvider',
    );
  }
  return ctx;
}
