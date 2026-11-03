'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { X } from 'lucide-react';

const TOAST_MS = 6000;
const TOAST_IN_MS = 280;
const TOAST_OUT_MS = 220;
const EASING = 'cubic-bezier(0.32, 0.72, 0, 1)';

export type ToastInput = {
  message: string;
  action?: { label: string; onSelect: () => void | Promise<void> };
};

type ToastState = ToastInput & { id: number };

const ToastContext = createContext<((toast: ToastInput) => void) | null>(null);

function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Desktop : depuis le bas. Mobile : depuis le haut. */
function offscreenTransform(): string {
  return window.matchMedia('(min-width: 768px)').matches
    ? 'translateY(16px)'
    : 'translateY(-16px)';
}

/**
 * Bandeau global. Anim entrée/sortie via Web Animations API
 * (fiable au montage, contrairement aux transitions CSS + setState).
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const hideTimer = useRef(0);
  const leaving = useRef(false);
  /** Incrémenté à chaque show : ignore un dismiss obsolète. */
  const generation = useRef(0);

  const clearHideTimer = useCallback(() => {
    window.clearTimeout(hideTimer.current);
  }, []);

  const dismiss = useCallback(async () => {
    if (leaving.current) return;
    leaving.current = true;
    const gen = generation.current;
    clearHideTimer();

    const el = panelRef.current;
    if (el && !reducedMotion()) {
      el.getAnimations().forEach((a) => a.cancel());
      try {
        await el.animate(
          [
            { opacity: 1, transform: 'translateY(0)' },
            { opacity: 0, transform: offscreenTransform() },
          ],
          { duration: TOAST_OUT_MS, easing: EASING, fill: 'forwards' },
        ).finished;
      } catch {
        // annulée si un nouveau toast arrive
      }
    }

    if (gen !== generation.current) {
      leaving.current = false;
      return;
    }
    setToast(null);
    leaving.current = false;
  }, [clearHideTimer]);

  const show = useCallback(
    (input: ToastInput) => {
      clearHideTimer();
      leaving.current = false;
      generation.current += 1;
      panelRef.current?.getAnimations().forEach((a) => a.cancel());
      setToast({ ...input, id: Date.now() });
      hideTimer.current = window.setTimeout(() => {
        void dismiss();
      }, TOAST_MS);
    },
    [clearHideTimer, dismiss],
  );

  useLayoutEffect(() => {
    if (!toast) return;
    const el = panelRef.current;
    if (!el) return;

    if (reducedMotion()) {
      el.style.opacity = '1';
      el.style.transform = 'translateY(0)';
      return;
    }

    el.getAnimations().forEach((a) => a.cancel());
    el.animate(
      [
        { opacity: 0, transform: offscreenTransform() },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: TOAST_IN_MS, easing: EASING, fill: 'forwards' },
    );
  }, [toast]);

  useEffect(() => clearHideTimer, [clearHideTimer]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-[80] flex justify-center px-4 md:top-auto md:bottom-6"
      >
        {toast ? (
          <div
            key={toast.id}
            ref={panelRef}
            className="pointer-events-auto flex max-w-md items-center gap-3 rounded-xl bg-[var(--text-primary)] py-2.5 pr-2 pl-4 text-sm text-[var(--background-elevated)] opacity-0 shadow-lg"
          >
            <span className="min-w-0 flex-1">{toast.message}</span>
            {toast.action ? (
              <button
                type="button"
                onClick={() => {
                  const action = toast.action;
                  void dismiss().then(() => {
                    void action?.onSelect();
                  });
                }}
                className="shrink-0 cursor-pointer rounded-lg px-2 py-1 font-medium underline-offset-2 hover:underline"
              >
                {toast.action.label}
              </button>
            ) : null}
            <button
              type="button"
              aria-label="Fermer"
              onClick={() => void dismiss()}
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" strokeWidth={1.75} aria-hidden />
            </button>
          </div>
        ) : null}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): (toast: ToastInput) => void {
  const show = useContext(ToastContext);
  if (!show) throw new Error('useToast must be used inside ToastProvider');
  return show;
}
