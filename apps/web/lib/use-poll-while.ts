import { useEffect } from 'react';

/**
 * Lance `run` tout de suite, puis à intervalle, tant que `active` est vrai.
 * Sert à faire évoluer le statut « En analyse » sans recharger la page.
 */
export function usePollWhile(
  active: boolean,
  run: () => void | Promise<void>,
  intervalMs = 2000,
): void {
  useEffect(() => {
    if (!active) return;
    void run();
    const id = window.setInterval(() => {
      void run();
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [active, run, intervalMs]);
}
