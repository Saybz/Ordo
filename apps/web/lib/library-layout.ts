'use client';

import { useCallback, useEffect, useState } from 'react';

export type LibraryLayout = 'list' | 'grid';

const STORAGE_KEY = 'ordo.library.layout';

/** Mémoire de session : survit au remount dossier (`key={id}`). */
let memory: LibraryLayout | null = null;

/** Après le premier mount client : les remounts peuvent lire memory sans mismatch SSR. */
let clientReady = false;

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

/**
 * Préférence liste / grille, partagée Mes documents ↔ dossiers.
 * Premier rendu = `'list'` (SSR = hydrate). Puis storage / mémoire.
 */
export function useLibraryLayout(): [
  LibraryLayout,
  (next: LibraryLayout) => void,
] {
  const [layout, setLayoutState] = useState<LibraryLayout>(() =>
    clientReady ? readStored() : 'list',
  );

  useEffect(() => {
    clientReady = true;
    setLayoutState(readStored());
  }, []);

  const setLayout = useCallback((next: LibraryLayout) => {
    writeStored(next);
    setLayoutState(next);
  }, []);

  return [layout, setLayout];
}
