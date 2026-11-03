'use client';

import { useAuth } from '@/components/auth-provider';
import { HomePage } from '@/components/home/home-page';
import { LandingPage } from '@/components/landing/landing-page';
import { LoadingScreen } from '@/components/ui/ordo-loader';

/**
 * `/` : vitrine si anonyme, accueil authentifié sinon.
 * Le shell n’entoure que la session (voir layout).
 */
export default function RootPage() {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <LandingPage />;
  }

  return <HomePage />;
}
