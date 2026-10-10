'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  NAV_ITEMS,
  isNavItemActive,
  navIconFillClass,
} from '@/components/shell/nav-items';

type BottomNavProps = {
  aVerifierCount?: number;
};

/** Onglets mobile (< md) : les quatre écrans quotidiens. Le reste est dans `MobileDrawer`. */
export function BottomNav({ aVerifierCount = 0 }: BottomNavProps) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Onglets"
      className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-30 mx-auto grid max-w-sm grid-cols-4 gap-1 rounded-3xl border border-[var(--border-default)] bg-[var(--background-elevated)]/95 p-1.5 shadow-lg backdrop-blur md:hidden"
    >
      {NAV_ITEMS.map((item) => {
        const active = isNavItemActive(item.href, pathname);
        const Icon = item.icon;
        const count = item.counted ? aVerifierCount : 0;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={`flex flex-col items-center gap-0.5 rounded-2xl px-1 py-2 text-[11px] transition-colors ${
              active
                ? 'bg-[var(--background-selected)] font-medium text-[var(--text-brand)]'
                : 'text-[var(--text-secondary)] active:bg-[var(--background-subtle)]'
            }`}
          >
            <span className="relative">
              <Icon
                aria-hidden
                className={`h-5 w-5 ${
                  active
                    ? 'text-[var(--icon-brand)]'
                    : 'text-[var(--icon-default)]'
                } ${navIconFillClass(item, active)}`}
                strokeWidth={1.75}
              />
              {count > 0 ? (
                <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--action-primary)] px-1 text-[10px] text-[var(--text-on-brand)]">
                  {count}
                </span>
              ) : null}
            </span>
            <span className="max-w-full truncate">
              {item.shortLabel ?? item.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
