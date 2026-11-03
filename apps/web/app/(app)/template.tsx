import type { ReactNode } from 'react';
import { PageEnter } from '@/components/shell/page-enter';

/**
 * Remonté à chaque navigation (contrairement au layout).
 * C’est ce qui déclenche l’entrée de page pendant que le shell reste.
 */
export default function AppTemplate({ children }: { children: ReactNode }) {
  return <PageEnter>{children}</PageEnter>;
}
