import type { Metadata } from 'next';
import { Suspense, type ReactNode } from 'react';
import { AuthProvider } from '@/components/auth-provider';
import { ToastProvider } from '@/components/ui/toast-provider';
import './globals.css';

export const metadata: Metadata = {
  title: 'Ordo',
  description: 'Assistant administratif personnel',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <Suspense
          fallback={
            <div className="flex flex-1 items-center justify-center text-[var(--text-secondary)]">
              Chargement…
            </div>
          }
        >
          <AuthProvider>
            <ToastProvider>{children}</ToastProvider>
          </AuthProvider>
        </Suspense>
      </body>
    </html>
  );
}
