'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth-provider';
import { LoadingScreen } from '@/components/ui/ordo-loader';
import { useToast } from '@/components/ui/toast-provider';

/** Redirige le compte démo hors des écrans import / Boîte. */
export function DemoFeatureGate({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const showToast = useToast();

  useEffect(() => {
    if (loading || !user) return;
    if (user.role === 'demo') {
      showToast({
        message: 'La démo n’inclut pas l’import ni la Boîte.',
      });
      router.replace('/');
    }
  }, [loading, user, router, showToast]);

  if (loading || !user || user.role === 'demo') {
    return <LoadingScreen />;
  }

  return children;
}
