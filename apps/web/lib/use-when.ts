import { useEffect } from 'react';

/**
 * Lance un effet async sans setState synchrone dans le body de useEffect
 * (eslint react-hooks/set-state-in-effect).
 */
export function useWhen(ready: boolean, run: () => void | Promise<void>): void {
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) return run();
    });
    return () => {
      cancelled = true;
    };
  }, [ready, run]);
}
