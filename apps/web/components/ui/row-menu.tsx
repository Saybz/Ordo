'use client';

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Ellipsis, EllipsisVertical } from 'lucide-react';
import { useIsClient } from '@/lib/use-is-client';

export type RowMenuItem = {
  label: string;
  icon: ReactNode;
  onSelect: () => void;
  tone?: 'default' | 'danger';
};

type RowMenuProps = {
  /** Nom accessible du déclencheur, ex. « Actions pour Bail ». */
  label: string;
  items: RowMenuItem[];
  className?: string;
  /** Remplace l'icône ⋮ (ex. avatar de la barre du haut). */
  trigger?: { content: ReactNode; className: string };
  /** Grille : points horizontaux · Liste : verticaux (défaut). */
  ellipsis?: 'vertical' | 'horizontal';
};

const defaultTriggerClass =
  'flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg md:h-8 md:w-8 text-[var(--icon-default)] hover:bg-[var(--background-subtle)] hover:text-[var(--text-primary)] aria-expanded:bg-[var(--background-subtle)]';

/** Grille : cible sur le média (overlay) — assez large au doigt si visible. */
const gridTriggerClass =
  'flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--icon-default)] hover:bg-[var(--background-subtle)] hover:text-[var(--text-primary)] aria-expanded:bg-[var(--background-subtle)]';

const MENU_MS = 200;
const GAP = 4;
const EDGE = 8;
/** Fallback avant mesure (min-w-44). */
const MENU_W_FALLBACK = 176;

/** Menu flottant ⋮ d'une ligne de bibliothèque. Se ferme au clic extérieur, sur Échap ou après un choix. */
export function RowMenu({
  label,
  items,
  className = '',
  trigger,
  ellipsis = 'vertical',
}: RowMenuProps) {
  const [open, setOpen] = useState(false);
  const [present, setPresent] = useState(false);
  const [entered, setEntered] = useState(false);
  const mounted = useIsClient();
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(
    null,
  );
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  function openMenu() {
    setPresent(true);
    setOpen(true);
    setEntered(false);
  }

  function closeMenu() {
    setOpen(false);
    setEntered(false);
    queueMicrotask(() => {
      triggerRef.current?.focus();
    });
  }

  function placeMenu() {
    const el = triggerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const menu = menuRef.current;
    const mw = menu?.offsetWidth || MENU_W_FALLBACK;
    const mh = menu?.offsetHeight || Math.max(48, items.length * 40 + 8);

    // Horizontal : ouvrir vers la droite si ça tient, sinon caler à droite du déclencheur.
    let left = r.left;
    if (left + mw > window.innerWidth - EDGE) {
      left = r.right - mw;
    }
    if (left < EDGE) left = EDGE;
    if (left + mw > window.innerWidth - EDGE) {
      left = Math.max(EDGE, window.innerWidth - EDGE - mw);
    }

    // Vertical : sous le bouton si possible, sinon au-dessus.
    let top = r.bottom + GAP;
    if (top + mh > window.innerHeight - EDGE) {
      top = r.top - GAP - mh;
    }
    if (top < EDGE) top = EDGE;

    setCoords({ top, left });
  }

  useLayoutEffect(() => {
    if (!present) return;
    placeMenu();
    const id = requestAnimationFrame(() => placeMenu());
    function onReposition() {
      placeMenu();
    }
    window.addEventListener('resize', onReposition);
    window.addEventListener('scroll', onReposition, true);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener('resize', onReposition);
      window.removeEventListener('scroll', onReposition, true);
    };
    // items.length : hauteur estimée
    // eslint-disable-next-line react-hooks/exhaustive-deps -- placeMenu lit items/refs
  }, [present, items.length]);

  /** Entrée : peindre fermé, puis ouvrir (sinon pas de transition). */
  useEffect(() => {
    if (!present || !open) return;
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => setEntered(true));
    });
    return () => cancelAnimationFrame(id);
  }, [present, open]);

  /** Focus le premier item une fois le menu visible. */
  useEffect(() => {
    if (!entered || !menuRef.current) return;
    menuRef.current.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }, [entered]);

  /** Démontage après la sortie. */
  useEffect(() => {
    if (open || !present) return;
    const reduce = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const t = window.setTimeout(() => setPresent(false), reduce ? 0 : MENU_MS);
    return () => window.clearTimeout(t);
  }, [open, present]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || menuRef.current?.contains(t)) {
        return;
      }
      closeMenu();
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') closeMenu();
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const menu =
    present && coords && mounted
      ? createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            style={{ top: coords.top, left: coords.left }}
            className={`ordo-menu fixed z-[70] min-w-44 rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] p-1 shadow-lg ${entered ? 'ordo-menu--in' : ''}`}
          >
            {items.map((item) => (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                // preventDefault : pas de perte de focus / clic fantôme vers le
                // Link sous-jacent de la ligne (navigation = « reload » visuel).
                onPointerDown={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  item.onSelect();
                  closeMenu();
                }}
                className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                  item.tone === 'danger'
                    ? 'text-[var(--status-error)] hover:bg-[var(--status-error-subtle)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>,
          document.body,
        )
      : null;

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={present ? menuId : undefined}
        onClick={() => (open ? closeMenu() : openMenu())}
        className={
          trigger?.className ??
          (ellipsis === 'horizontal' ? gridTriggerClass : defaultTriggerClass)
        }
      >
        {trigger?.content ??
          (ellipsis === 'horizontal' ? (
            <Ellipsis className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
          ) : (
            <EllipsisVertical
              className="h-4 w-4"
              strokeWidth={1.75}
              aria-hidden
            />
          ))}
      </button>
      {menu}
    </div>
  );
}
