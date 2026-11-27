'use client';

import { useSyncExternalStore } from 'react';
import { canShareFiles } from '@/lib/library-share';

/** Capacité Web Share fichiers — false au SSR / avant hydratation. */
export function useCanShareFiles(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => canShareFiles(),
    () => false,
  );
}
