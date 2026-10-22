import type { ReactNode } from 'react';

/** Entrée légère du contenu principal (utilisé par le `template` `(app)`). */
export function PageEnter({ children }: { children: ReactNode }) {
  return <div className="ordo-page-enter">{children}</div>;
}
