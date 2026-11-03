'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LoadingScreen } from '@/components/ui/ordo-loader';

/** Ancienne porte d’entrée — redirige vers la vitrine. */
export default function LoginRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/');
  }, [router]);

  return (
    <main className="flex flex-1 flex-col">
      <LoadingScreen />
    </main>
  );
}
