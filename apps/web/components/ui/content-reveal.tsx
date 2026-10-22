import type { ReactNode } from 'react';

type ContentRevealProps = {
  state: 'loading' | 'ready' | 'error';
  loading: ReactNode;
  error?: ReactNode;
  children: ReactNode;
  /** Classe sur le conteneur « prêt » (ex. fiche document). */
  readyClassName?: string;
};

/**
 * Crossfade léger skeleton/loader → contenu (même courbe que le reste du motion).
 * Remonte le nœud à chaque changement d’état via `key`.
 */
export function ContentReveal({
  state,
  loading,
  error,
  children,
  readyClassName = '',
}: ContentRevealProps) {
  if (state === 'loading') {
    return (
      <div key="loading" className="ordo-content-in">
        {loading}
      </div>
    );
  }
  if (state === 'error') {
    return (
      <div key="error" className="ordo-content-in">
        {error}
      </div>
    );
  }
  return (
    <div key="ready" className={readyClassName || 'ordo-content-in'}>
      {children}
    </div>
  );
}
