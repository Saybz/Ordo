'use client';

import { useCallback, useSyncExternalStore } from 'react';

export type LibraryLayout = 'list' | 'grid';

const STORAGE_KEY = 'ordo.library.layout';
const CHANGE_EVENT = 'ordo-library-layout';

/** Mémoire de session : survit au remount dossier (`key={id}`). */
let memory: LibraryLayout | null = null;

function readStored(): LibraryLayout {
  if (memory === 'grid' || memory === 'list') return memory;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === 'grid' || raw === 'list') {
      memory = raw;
      return raw;
    }
  } catch {
    /* private mode */
  }
  return 'list';
}

function writeStored(next: LibraryLayout) {
  memory = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* ignore */
  }
}

function subscribe(onStoreChange: () => void): () => void {
  const onChange = () => onStoreChange();
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

/**
 * Préférence liste / grille, partagée Mes documents ↔ dossiers.
 * SSR / hydrate = `'list'` ; ensuite storage via `useSyncExternalStore`.
 */
export function useLibraryLayout(): [
  LibraryLayout,
  (next: LibraryLayout) => void,
] {
  const layout = useSyncExternalStore(
    subscribe,
    readStored,
    (): LibraryLayout => 'list',
  );

  const setLayout = useCallback((next: LibraryLayout) => {
    writeStored(next);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  return [layout, setLayout];
}
