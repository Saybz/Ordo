'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

/** État local du mode sélection Documents (Mes documents / Folder). */
export function useLibrarySelection() {
  const [active, setActive] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());

  const exit = useCallback(() => {
    setActive(false);
    setSelected(new Set());
  }, []);

  const enter = useCallback((initialId?: string) => {
    setActive(true);
    setSelected(initialId ? new Set([initialId]) : new Set());
  }, []);

  const toggle = useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    setSelected(new Set());
  }, []);

  useEffect(() => {
    if (!active) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') exit();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, exit]);

  return useMemo(
    () => ({
      active,
      selected,
      count: selected.size,
      enter,
      exit,
      toggle,
      clear,
      isSelected: (id: string) => selected.has(id),
    }),
    [active, selected, enter, exit, toggle, clear],
  );
}

export type LibrarySelection = ReturnType<typeof useLibrarySelection>;
