import type { Metadata } from 'next';
import { Suspense, type ReactNode } from 'react';
import { AuthProvider } from '@/components/auth-provider';
import { ToastProvider } from '@/components/ui/toast-provider';
import './globals.css';

export const metadata: Metadata = {
  title: 'Ordo',
  description: 'Assistant administratif personnel',
  applicationName: 'Ordo',
  appleWebApp: {
    capable: true,
    title: 'Ordo',
    statusBarStyle: 'default',
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [{ url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
    apple: [
      {
        url: '/icons/apple-touch-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  },
  themeColor: '#4a8e8e',
  other: {
    'mobile-web-app-capable': 'yes',
  },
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
