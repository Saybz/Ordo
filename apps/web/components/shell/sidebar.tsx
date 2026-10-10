'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CORBEILLE_ITEM,
  NAV_ITEMS,
  isNavItemActive,
  type NavItem,
} from '@/components/shell/nav-items';

type SidebarProps = {
  aVerifierCount?: number;
};

/** Tablette : rail d'icônes. Ordinateur : libellés complets. Mobile : remplacée par `BottomNav`. */
export function Sidebar({ aVerifierCount = 0 }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="hidden h-full min-h-0 w-16 shrink-0 flex-col self-stretch bg-[var(--background-subtle)] px-2 py-4 md:flex lg:w-60 lg:px-3">
      <nav className="flex flex-1 flex-col gap-1">
        {NAV_ITEMS.map((item) => (
          <SidebarLink
            key={item.href}
            item={item}
            active={isNavItemActive(item.href, pathname)}
            count={item.counted ? aVerifierCount : 0}
          />
        ))}
        <div className="mt-auto">
          <SidebarLink
            item={CORBEILLE_ITEM}
            active={isNavItemActive(CORBEILLE_ITEM.href, pathname)}
            count={0}
          />
        </div>
      </nav>
    </aside>
  );
}

function SidebarLink({
  item,
  active,
  count,
}: {
  item: NavItem;
  active: boolean;
  count: number;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      title={item.label}
      aria-current={active ? 'page' : undefined}
      className={`relative flex items-center justify-center gap-3 rounded-xl px-3 py-2.5 text-sm lg:justify-start ${
        active
          ? 'bg-[var(--background-selected)] font-medium text-[var(--text-brand)]'
          : 'text-[var(--text-secondary)] hover:bg-[var(--background-selected)]/60'
      }`}
    >
      <Icon
        aria-hidden
        className={`h-4 w-4 shrink-0 ${
          active ? 'text-[var(--icon-brand)]' : 'text-[var(--icon-default)]'
        }`}
        strokeWidth={1.75}
      />
      <span className="sr-only flex-1 lg:not-sr-only">{item.label}</span>
      {count > 0 ? (
        <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--action-primary)] px-1 text-[10px] text-[var(--text-on-brand)] lg:static lg:h-5 lg:min-w-5 lg:px-1.5 lg:text-xs">
          {count}
        </span>
      ) : null}
    </Link>
  );
}
