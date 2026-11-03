import type { MetadataRoute } from 'next';

/** Manifest PWA : installable, pas d’offline. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Ordo',
    short_name: 'Ordo',
    description: 'Assistant administratif personnel',
    start_url: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#faf8f5',
    theme_color: '#4a8e8e',
    lang: 'fr',
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
