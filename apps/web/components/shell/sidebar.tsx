'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CORBEILLE_ITEM,
  NAV_ITEMS,
  isNavItemActive,
  navIconFillClass,
  type NavItem,
} from '@/components/shell/nav-items';

type SidebarNavProps = {
  aVerifierCount: number;
  /** `rail` : icônes seules en tablette, libellés dès `lg`. `full` : libellés toujours (tiroir mobile). */
  variant: 'rail' | 'full';
  onNavigate?: () => void;
};

/** Contenu commun à la barre latérale (tablette, ordinateur) et au tiroir mobile. */
export function SidebarNav({
  aVerifierCount,
  variant,
  onNavigate,
}: SidebarNavProps) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigation principale"
      className="flex flex-1 flex-col gap-1"
    >
      {NAV_ITEMS.map((item) => (
        <SidebarLink
          key={item.href}
          item={item}
          variant={variant}
          active={isNavItemActive(item.href, pathname)}
          count={item.counted ? aVerifierCount : 0}
          onNavigate={onNavigate}
        />
      ))}
      <div className="mt-auto">
        <SidebarLink
          item={CORBEILLE_ITEM}
          variant={variant}
          active={isNavItemActive(CORBEILLE_ITEM.href, pathname)}
          count={0}
          onNavigate={onNavigate}
        />
      </div>
    </nav>
  );
}

/** Tablette : rail d'icônes. Ordinateur : libellés complets. Mobile : onglets en bas + tiroir. */
export function Sidebar({ aVerifierCount = 0 }: { aVerifierCount?: number }) {
  return (
    <aside className="hidden h-full min-h-0 w-16 shrink-0 flex-col self-stretch bg-[var(--background-subtle)] px-2 py-4 md:flex lg:w-60 lg:px-3">
      <SidebarNav aVerifierCount={aVerifierCount} variant="rail" />
    </aside>
  );
}

function SidebarLink({
  item,
  variant,
  active,
  count,
  onNavigate,
}: {
  item: NavItem;
  variant: SidebarNavProps['variant'];
  active: boolean;
  count: number;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  const rail = variant === 'rail';
  return (
    <Link
      href={item.href}
      title={rail ? item.label : undefined}
      aria-current={active ? 'page' : undefined}
      onClick={onNavigate}
      className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${
        rail ? 'justify-center lg:justify-start' : 'justify-start'
      } ${
        active
          ? 'bg-[var(--background-selected)] font-medium text-[var(--text-brand)]'
          : 'text-[var(--text-secondary)] hover:bg-[var(--background-selected)]/60'
      }`}
    >
      <Icon
        aria-hidden
        className={`h-4 w-4 shrink-0 ${
          active ? 'text-[var(--icon-brand)]' : 'text-[var(--icon-default)]'
        } ${navIconFillClass(item, active)}`}
        strokeWidth={1.75}
      />
      <span className={rail ? 'sr-only flex-1 lg:not-sr-only' : 'flex-1'}>
        {item.label}
      </span>
      {count > 0 ? (
        <span
          className={
            rail
              ? 'absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--action-primary)] px-1 text-[10px] text-[var(--text-on-brand)] lg:static lg:h-5 lg:min-w-5 lg:px-1.5 lg:text-xs'
              : 'flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--action-primary)] px-1.5 text-xs text-[var(--text-on-brand)]'
          }
        >
          {count}
        </span>
      ) : null}
    </Link>
  );
}
