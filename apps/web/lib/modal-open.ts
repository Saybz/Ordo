'use client';

import { useEffect, useSyncExternalStore } from 'react';

let openCount = 0;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

/** Une modale `showModal` est ouverte (compteur, empilable). */
export function getModalOpen(): boolean {
  return openCount > 0;
}

export function subscribeModalOpen(onStoreChange: () => void): () => void {
  listeners.add(onStoreChange);
  return () => listeners.delete(onStoreChange);
}

export function beginModalOpen(): void {
  openCount += 1;
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.ordoModal = '1';
  }
  emit();
}

export function endModalOpen(): void {
  openCount = Math.max(0, openCount - 1);
  if (typeof document !== 'undefined') {
    if (openCount === 0) delete document.documentElement.dataset.ordoModal;
    else document.documentElement.dataset.ordoModal = '1';
  }
  emit();
}

/** Abonnement React : true tant qu’au moins une modale Ordo est ouverte. */
export function useModalOpen(): boolean {
  return useSyncExternalStore(subscribeModalOpen, getModalOpen, () => false);
}

/** Incrémente le compteur pendant le montage / `open`. */
export function useRegisterModalOpen(open: boolean): void {
  useEffect(() => {
    if (!open) return;
    beginModalOpen();
    return () => endModalOpen();
  }, [open]);
}
