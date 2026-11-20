'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import type { DemarcheSummary } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { CreateDemarcheSidebarButton } from '@/components/demarches/create-demarche-sidebar-button';
import { AccountNavHeader } from '@/components/shell/account-drawer-section';
import { DemarcheDueDot } from '@/components/shell/demarche-due-dot';
import {
  CORBEILLE_ITEM,
  DEMARCHE_ITEM,
  NAV_ITEMS,
  isNavItemActive,
  navIconFillClass,
  navItemCount,
  navItemsForRole,
  type NavCounts,
  type NavItem,
} from '@/components/shell/nav-items';
import { SignOutNavButton } from '@/components/shell/sign-out-nav-button';
import {
  demarcheDueDotLabel,
  demarcheDueUrgency,
  demarcheListUrgency,
} from '@/lib/demarche-due';

type SidebarNavProps = {
  counts: NavCounts;
  /** Démarches en cours, déjà triées (date la plus proche d'abord). */
  demarches: DemarcheSummary[];
  /** `rail` : icônes seules en tablette, libellés dès `lg`. `full` : libellés toujours (tiroir mobile). */
  variant: 'rail' | 'full';
  /**
   * Tiroir mobile : masque Accueil / Documents / Non lus / À vérifier
   * (déjà dans la bottom nav).
   */
  hideTabItems?: boolean;
  onNavigate?: () => void;
};

/** Contenu commun à la barre latérale (tablette, ordinateur) et au tiroir mobile. */
export function SidebarNav({
  counts,
  demarches,
  variant,
  hideTabItems = false,
  onNavigate,
}: SidebarNavProps) {
  const { user } = useAuth();
  const pathname = usePathname();
  const from = useSearchParams().get('from');
  const base = navItemsForRole(user?.role, NAV_ITEMS);
  const items = hideTabItems ? base.filter((item) => !item.tab) : base;

  return (
    <nav
      aria-label="Navigation principale"
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="flex shrink-0 flex-col gap-1">
        {items.map((item) => (
          <SidebarLink
            key={item.href}
            item={item}
            variant={variant}
            active={isNavItemActive(item.href, pathname, from)}
            count={navItemCount(item, counts)}
            onNavigate={onNavigate}
          />
        ))}
      </div>
      <DemarchesSection
        demarches={demarches}
        variant={variant}
        pathname={pathname}
        onNavigate={onNavigate}
      />
      <div className="mt-2 flex shrink-0 flex-col gap-1 border-t border-[var(--border-default)] pt-3">
        {variant === 'rail' ? (
          <>
            <AccountNavHeader variant="rail" />
            <div
              aria-hidden
              className="mx-3 my-1 hidden h-px bg-[var(--border-default)] lg:block"
            />
          </>
        ) : null}
        <SidebarLink
          item={CORBEILLE_ITEM}
          variant={variant}
          active={isNavItemActive(CORBEILLE_ITEM.href, pathname, from)}
          count={0}
          onNavigate={onNavigate}
        />
        <SignOutNavButton variant={variant} onNavigate={onNavigate} />
      </div>
    </nav>
  );
}

/** Tablette : rail d'icônes. Ordinateur : libellés complets. Mobile : onglets en bas + tiroir. */
export function Sidebar({
  counts,
  demarches,
}: {
  counts: NavCounts;
  demarches: DemarcheSummary[];
}) {
  return (
    <aside className="hidden h-full min-h-0 w-16 shrink-0 flex-col self-stretch overflow-hidden bg-[var(--background-subtle)] px-2 py-4 md:flex lg:w-60 lg:px-3">
      <SidebarNav counts={counts} demarches={demarches} variant="rail" />
    </aside>
  );
}

function DemarchesSection({
  demarches,
  variant,
  pathname,
  onNavigate,
}: {
  demarches: DemarcheSummary[];
  variant: SidebarNavProps['variant'];
  pathname: string;
  onNavigate?: () => void;
}) {
  const rail = variant === 'rail';
  const listUrgency = demarcheListUrgency(demarches.map((d) => d.dueOn));
  const listLabel =
    listUrgency === 'overdue'
      ? 'Au moins une date limite dépassée'
      : listUrgency === 'soon'
        ? 'Au moins une date limite dans 7 jours ou moins'
        : null;
  const railActive = isNavItemActive(DEMARCHE_ITEM.href, pathname);
  const RailIcon = DEMARCHE_ITEM.icon;

  return (
    <div
      className={`flex min-h-0 flex-1 flex-col gap-1 ${rail ? 'mt-2' : 'mt-5'}`}
    >
      {rail ? (
        <Link
          href={DEMARCHE_ITEM.href}
          title={DEMARCHE_ITEM.label}
          aria-current={railActive ? 'page' : undefined}
          onClick={onNavigate}
          className={`relative flex shrink-0 items-center justify-center rounded-xl px-3 py-2.5 text-sm lg:hidden ${
            railActive
              ? 'bg-[var(--background-selected)] font-medium text-[var(--text-brand)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--background-selected)]/60'
          }`}
        >
          <RailIcon
            aria-hidden
            className={`h-4 w-4 shrink-0 ${
              railActive
                ? 'text-[var(--icon-brand)]'
                : 'text-[var(--icon-default)]'
            } ${navIconFillClass(DEMARCHE_ITEM, railActive)}`}
            strokeWidth={1.75}
          />
          <span className="sr-only">{DEMARCHE_ITEM.label}</span>
          {listUrgency && listLabel ? (
            <DemarcheDueDot
              urgency={listUrgency}
              label={listLabel}
              placement="rail"
            />
          ) : null}
        </Link>
      ) : null}

      <div
        className={
          rail
            ? 'hidden min-h-0 flex-1 flex-col gap-1 lg:flex'
            : 'flex min-h-0 flex-1 flex-col gap-1'
        }
      >
        <div className="group flex shrink-0 items-center gap-1 px-2 pt-1 pb-0.5">
          <Link
            href="/demarches"
            aria-current={pathname === '/demarches' ? 'page' : undefined}
            aria-label="Toutes les démarches"
            title="Toutes les démarches"
            onClick={onNavigate}
            className={`flex min-w-0 flex-1 items-center gap-1 rounded-lg px-1 py-1 transition-colors ${
              pathname === '/demarches'
                ? 'bg-[var(--background-selected)] text-[var(--text-brand)]'
                : 'text-[var(--text-tertiary)] hover:bg-[var(--background-selected)]/60 hover:text-[var(--text-secondary)]'
            }`}
          >
            <span className="min-w-0 truncate text-[10px] font-medium tracking-wide uppercase">
              Démarches
            </span>
            <span
              className={`flex shrink-0 items-center gap-0.5 text-[10px] font-medium normal-case tracking-normal ${
                pathname === '/demarches'
                  ? 'text-[var(--text-brand)]'
                  : 'text-[var(--text-brand)]/80 group-hover:text-[var(--text-brand)]'
              }`}
            >
              Toutes
              <ChevronRight aria-hidden className="h-3 w-3" strokeWidth={2} />
            </span>
          </Link>
          <CreateDemarcheSidebarButton
            alwaysVisible={variant === 'full'}
            onNavigate={onNavigate}
          />
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain">
          {demarches.map((demarche) => {
            const href = `/demarches/${demarche.id}`;
            const active = pathname === href;
            const urgency = demarcheDueUrgency(demarche.dueOn);
            const label = demarcheDueDotLabel(demarche.dueOn);
            return (
              <Link
                key={demarche.id}
                href={href}
                aria-current={active ? 'page' : undefined}
                onClick={onNavigate}
                className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm ${
                  active
                    ? 'bg-[var(--background-selected)] font-medium text-[var(--text-brand)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--background-selected)]/60'
                }`}
              >
                <span className="min-w-0 flex-1 truncate">{demarche.name}</span>
                {urgency && label ? (
                  <DemarcheDueDot urgency={urgency} label={label} />
                ) : null}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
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
