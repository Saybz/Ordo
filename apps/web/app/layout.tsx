import type { Metadata } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import { Suspense, type ReactNode } from 'react';
import { AuthProvider } from '@/components/auth-provider';
import { LoadingScreen } from '@/components/ui/ordo-loader';
import { ToastProvider } from '@/components/ui/toast-provider';
import './globals.css';

/** Corps UI (nav, listes, boutons) — aligné token `--font-family-sans`. */
const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

/** Titres de page (h1) — Plus Jakarta Sans. */
const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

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
    // Pas de petit favicon.ico : iOS le padde sur fond blanc dans le Share Sheet.
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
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
    <html
      lang="fr"
      className={`h-full antialiased ${inter.variable} ${plusJakarta.variable}`}
    >
      <body className="flex min-h-full flex-col">
        <Suspense fallback={<LoadingScreen />}>
          <AuthProvider>
            <ToastProvider>{children}</ToastProvider>
          </AuthProvider>
        </Suspense>
      </body>
    </html>
  );
}
