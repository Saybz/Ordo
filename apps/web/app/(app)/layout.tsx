import type { ReactNode } from 'react';
import { AppShell } from '@/components/shell/app-shell';

/** Shell unique pour les routes authentifiées : survit aux navigations. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
