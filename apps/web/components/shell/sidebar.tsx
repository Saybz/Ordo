'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Clock, Folder, LayoutGrid, Star, type LucideIcon } from 'lucide-react';

const NAV: ReadonlyArray<{
  href: string;
  label: string;
  icon: LucideIcon;
}> = [
  { href: '/', label: 'Accueil', icon: LayoutGrid },
  { href: '/documents', label: 'Mes documents', icon: Folder },
  { href: '/favoris', label: 'Favoris', icon: Star },
  { href: '/a-verifier', label: 'À vérifier', icon: Clock },
];

type SidebarProps = {
  aVerifierCount?: number;
};

export function Sidebar({ aVerifierCount = 0 }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="flex h-full min-h-0 w-60 shrink-0 flex-col self-stretch bg-[var(--background-subtle)] px-3 py-4">
      <nav className="flex flex-1 flex-col gap-1">
        {NAV.map((item) => {
          const active =
            item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${
                active
                  ? 'bg-[var(--background-selected)] font-medium text-[var(--text-brand)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--background-selected)]/60'
              }`}
            >
              <Icon
                aria-hidden
                className={`h-4 w-4 shrink-0 ${
                  active
                    ? 'text-[var(--icon-brand)]'
                    : 'text-[var(--icon-default)]'
                }`}
                strokeWidth={1.75}
              />
              <span className="flex-1">{item.label}</span>
              {item.href === '/a-verifier' && aVerifierCount > 0 ? (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--action-primary)] px-1.5 text-xs text-[var(--text-on-brand)]">
                  {aVerifierCount}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
