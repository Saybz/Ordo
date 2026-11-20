'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { OrdoMark, OrdoMarkSvg } from '@/components/brand/ordo-mark';
import { MobileAskDock } from '@/components/shell/mobile-ask-dock';
import {
  TAB_ITEMS,
  isNavItemActive,
  navIconFillClass,
  navItemCount,
  type NavCounts,
  type NavItem,
} from '@/components/shell/nav-items';
import { tapHaptic } from '@/lib/haptic';

type BottomNavProps = {
  counts: NavCounts;
};

type TabPill = { x: number; y: number; w: number; h: number };

const TAB_LEFT = TAB_ITEMS.slice(0, 2);
const TAB_RIGHT = TAB_ITEMS.slice(2);
const ASK_MARK_SIZE = 48;
const TAB_PILL_MS = 320;
const TAB_PILL_EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
/**
 * AppShell est remonté à chaque page : la position de pastille doit
 * survivre hors du composant pour animer d’un onglet à l’autre.
 */
let persistedTabPill: { pathname: string; pill: TabPill } | null = null;
/** Nudge fermeture (antihoraire), en degrés. */
const ASK_NUDGE_DEG = 70;
const ASK_NUDGE_MS = 480;
/** Tour complet pendant que Demander est ouvert. */
const ASK_SPIN_MS = 8000;
/** Surcouche d’ouverture : plus vite au départ, puis croisière — sans arrêt. */
const ASK_OPEN_BURST_RATE = 2.6;
const ASK_EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';

function readRotationDeg(el: HTMLElement): number {
  const raw = getComputedStyle(el).transform;
  if (!raw || raw === 'none') return 0;
  const m = new DOMMatrixReadOnly(raw);
  return (Math.atan2(m.b, m.a) * 180) / Math.PI;
}

function clearMarkTransforms(mark: HTMLElement) {
  mark.getAnimations().forEach((a) => a.cancel());
  mark.style.transform = '';
}

function easeOutCubic(t: number) {
  return 1 - (1 - t) ** 3;
}

/** Onglets mobile (< md) : Accueil, Documents, bulle Demander, Non lus, À vérifier. */
export function BottomNav({ counts }: BottomNavProps) {
  const pathname = usePathname();
  const from = useSearchParams().get('from');
  const onAskPage = pathname === '/demander';
  const [askOpen, setAskOpen] = useState(false);
  const [askPath, setAskPath] = useState(pathname);
  const askActive = askOpen && askPath === pathname && !onAskPage;
  const markRef = useRef<HTMLSpanElement>(null);
  const askActiveRef = useRef(false);
  const tabRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const pillRef = useRef<HTMLSpanElement>(null);
  const pillVisible = TAB_ITEMS.some((item) =>
    isNavItemActive(item.href, pathname, from),
  );

  const closeAsk = useCallback(() => setAskOpen(false), []);
  const openAsk = useCallback(() => {
    setAskPath(pathname);
    setAskOpen(true);
  }, [pathname]);

  const measureTabAt = useCallback((index: number): TabPill | null => {
    const tab = tabRefs.current[index];
    if (!tab) return null;
    return {
      x: tab.offsetLeft,
      y: tab.offsetTop,
      w: tab.offsetWidth,
      h: tab.offsetHeight,
    };
  }, []);

  const placePill = useCallback(
    (to: TabPill, from: TabPill | null) => {
      const pill = pillRef.current;
      if (!pill) return;

      pill.style.width = `${to.w}px`;
      pill.style.height = `${to.h}px`;
      pill.style.transform = `translate(${to.x}px, ${to.y}px)`;
      persistedTabPill = { pathname, pill: to };

      const canAnimate =
        from &&
        typeof pill.animate === 'function' &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
        (from.x !== to.x ||
          from.y !== to.y ||
          from.w !== to.w ||
          from.h !== to.h);
      if (!canAnimate || !from) return;

      pill.getAnimations().forEach((a) => a.cancel());
      pill.animate(
        [
          {
            transform: `translate(${from.x}px, ${from.y}px)`,
            width: `${from.w}px`,
            height: `${from.h}px`,
          },
          {
            transform: `translate(${to.x}px, ${to.y}px)`,
            width: `${to.w}px`,
            height: `${to.h}px`,
          },
        ],
        {
          duration: TAB_PILL_MS,
          easing: TAB_PILL_EASE,
        },
      );
    },
    [pathname],
  );

  useLayoutEffect(() => {
    const toIndex = TAB_ITEMS.findIndex((item) =>
      isNavItemActive(item.href, pathname, from),
    );
    if (toIndex < 0) return;

    const id = requestAnimationFrame(() => {
      const to = measureTabAt(toIndex);
      if (!to) return;

      let fromPill: TabPill | null = null;
      if (persistedTabPill && persistedTabPill.pathname !== pathname) {
        const fromIndex = TAB_ITEMS.findIndex((item) =>
          isNavItemActive(item.href, persistedTabPill!.pathname),
        );
        fromPill =
          (fromIndex >= 0 ? measureTabAt(fromIndex) : null) ??
          persistedTabPill.pill;
      }
      placePill(to, fromPill);
    });
    return () => cancelAnimationFrame(id);
  }, [pathname, from, counts, measureTabAt, placePill]);

  useEffect(() => {
    function onResize() {
      const toIndex = TAB_ITEMS.findIndex((item) =>
        isNavItemActive(item.href, pathname, from),
      );
      if (toIndex < 0) return;
      const to = measureTabAt(toIndex);
      if (to) placePill(to, null);
    }
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [pathname, from, measureTabAt, placePill]);

  /**
   * Ouverture : un seul tour infini, accéléré au départ puis croisière
   * (pas de handoff qui s’arrête).
   * Fermeture : depuis l’angle courant, nudge antihoraire → 0.
   */
  useEffect(() => {
    const markNode = markRef.current;
    if (!markNode || typeof markNode.animate !== 'function') return;
    const mark: HTMLElement = markNode;

    const wasActive = askActiveRef.current;
    askActiveRef.current = askActive;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      clearMarkTransforms(mark);
      return;
    }

    let cancelled = false;
    let burstRaf = 0;

    async function run() {
      if (askActive) {
        clearMarkTransforms(mark);
        const spin = mark.animate(
          [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }],
          {
            duration: ASK_SPIN_MS,
            easing: 'linear',
            iterations: Infinity,
          },
        );
        spin.playbackRate = ASK_OPEN_BURST_RATE;
        const burstStart = performance.now();
        const tick = (now: number) => {
          if (cancelled || !askActiveRef.current) return;
          const p = Math.min(1, (now - burstStart) / ASK_NUDGE_MS);
          spin.playbackRate =
            ASK_OPEN_BURST_RATE + (1 - ASK_OPEN_BURST_RATE) * easeOutCubic(p);
          if (p < 1) burstRaf = requestAnimationFrame(tick);
        };
        burstRaf = requestAnimationFrame(tick);
        return;
      }

      if (!wasActive) return;

      const from = readRotationDeg(mark);
      clearMarkTransforms(mark);
      mark.style.transform = `rotate(${from}deg)`;
      try {
        const close = mark.animate(
          [
            { transform: `rotate(${from}deg)` },
            {
              transform: `rotate(${from - ASK_NUDGE_DEG}deg)`,
              offset: 0.55,
            },
            { transform: 'rotate(0deg)' },
          ],
          {
            duration: ASK_NUDGE_MS,
            easing: ASK_EASE,
            fill: 'forwards',
          },
        );
        await close.finished;
        if (typeof close.commitStyles === 'function') close.commitStyles();
        close.cancel();
      } catch {
        return;
      }
      if (cancelled) return;
      mark.style.transform = '';
    }

    void run();
    return () => {
      cancelled = true;
      if (burstRaf) cancelAnimationFrame(burstRaf);
    };
  }, [askActive]);

  return (
    <>
      <MobileAskDock open={askActive} onClose={closeAsk} />

      <nav
        aria-label="Onglets"
        className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-50 mx-auto grid max-w-sm grid-cols-5 items-end gap-0.5 overflow-visible rounded-3xl border border-[var(--border-default)] bg-[var(--background-elevated)]/95 p-1.5 shadow-lg backdrop-blur md:hidden"
      >
        <span
          ref={pillRef}
          aria-hidden
          className={`pointer-events-none absolute top-0 left-0 rounded-2xl bg-[var(--status-success-subtle)] ${
            pillVisible ? 'opacity-100' : 'opacity-0'
          }`}
        />
        {TAB_LEFT.map((item, index) => (
          <TabLink
            key={item.href}
            item={item}
            counts={counts}
            tabRef={(el) => {
              tabRefs.current[index] = el;
            }}
          />
        ))}

        <div className="relative z-10 flex h-full min-h-[3.25rem] items-end justify-center">
          <button
            type="button"
            aria-label={
              onAskPage ? 'Revenir au champ Demander' : 'Demander à Ordo'
            }
            aria-expanded={askActive}
            aria-current={onAskPage ? 'page' : undefined}
            onClick={() => {
              tapHaptic();
              if (onAskPage) {
                const field = document.getElementById('demander-ask');
                field?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                field?.querySelector('input')?.focus();
                return;
              }
              if (askActive) closeAsk();
              else openAsk();
            }}
            className={`absolute bottom-0 left-1/2 z-10 flex h-14 w-14 -translate-x-1/2 -translate-y-5 items-center justify-center rounded-full border border-[var(--border-default)] transition-[background-color,box-shadow] duration-200 ${
              askActive || onAskPage
                ? 'bg-[var(--action-primary)] shadow-lg'
                : 'bg-[var(--background-elevated)]'
            }`}
          >
            <span ref={markRef} className="inline-flex will-change-transform">
              {askActive ? (
                <OrdoMarkSvg
                  variant="ask"
                  width={ASK_MARK_SIZE}
                  height={ASK_MARK_SIZE}
                  className="ordo-ask-mark text-[var(--text-on-brand)] [&_rect]:fill-[var(--text-on-brand)]"
                />
              ) : (
                <OrdoMark
                  size={ASK_MARK_SIZE}
                  className={
                    onAskPage
                      ? 'text-[var(--text-on-brand)]'
                      : 'text-[var(--action-primary)]'
                  }
                />
              )}
            </span>
          </button>
        </div>

        {TAB_RIGHT.map((item, index) => (
          <TabLink
            key={item.href}
            item={item}
            counts={counts}
            tabRef={(el) => {
              tabRefs.current[TAB_LEFT.length + index] = el;
            }}
          />
        ))}
      </nav>
    </>
  );
}

function TabLink({
  item,
  counts,
  tabRef,
}: {
  item: NavItem;
  counts: NavCounts;
  tabRef: (el: HTMLAnchorElement | null) => void;
}) {
  const pathname = usePathname();
  const from = useSearchParams().get('from');
  const active = isNavItemActive(item.href, pathname, from);
  const Icon = item.icon;
  const count = navItemCount(item, counts);

  return (
    <Link
      ref={tabRef}
      href={item.href}
      aria-current={active ? 'page' : undefined}
      className={`relative z-10 flex flex-col items-center gap-0.5 rounded-2xl px-0.5 py-2 text-[11px] transition-colors ${
        active
          ? 'font-medium text-[var(--text-brand)]'
          : 'text-[var(--text-secondary)] active:bg-[var(--background-subtle)]'
      }`}
    >
      <span className="relative">
        <Icon
          aria-hidden
          className={`h-5 w-5 ${
            active ? 'text-[var(--icon-brand)]' : 'text-[var(--icon-default)]'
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
}
