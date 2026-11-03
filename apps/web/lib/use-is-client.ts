import { useSyncExternalStore } from 'react';

/** `true` après hydratation (portails, `document`). */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}
