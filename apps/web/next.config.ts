import type { NextConfig } from 'next';

/** Hôtes autorisés en dev (LAN + localhost) : Next bloque sinon les chunks /_next. */
function allowedHostsFromWebOrigin(): string[] {
  const raw = process.env.WEB_ORIGIN?.trim();
  if (!raw) return [];
  const hosts: string[] = [];
  for (const part of raw.split(',')) {
    try {
      hosts.push(new URL(part.trim()).hostname);
    } catch {
      /* ignore invalid */
    }
  }
  return hosts;
}

const apiProxyTarget = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:3001'
).replace(/\/$/, '');

const nextConfig: NextConfig = {
  transpilePackages: ['@ordo/shared-types'],
  cacheComponents: true,
  partialPrefetching: true,
  allowedDevOrigins: [
    'localhost',
    '127.0.0.1',
    '192.168.1.60',
    ...allowedHostsFromWebOrigin(),
  ],
  async rewrites() {
    return [
      {
        source: '/ordo-api/:path*',
        destination: `${apiProxyTarget}/:path*`,
      },
    ];
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
