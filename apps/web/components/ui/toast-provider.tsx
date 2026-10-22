'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { X } from 'lucide-react';

const TOAST_MS = 6000;

export type ToastInput = {
  message: string;
  action?: { label: string; onSelect: () => void | Promise<void> };
};

type ToastState = ToastInput & { id: number };

const ToastContext = createContext<((toast: ToastInput) => void) | null>(null);

/** Au niveau du layout : le bandeau survit à une navigation (ex. suppression depuis le détail). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);

  const show = useCallback((input: ToastInput) => {
    setToast({ ...input, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex justify-center px-4 md:bottom-6"
      >
        {toast ? (
          <div
            key={toast.id}
            className="pointer-events-auto flex max-w-md items-center gap-3 rounded-xl bg-[var(--text-primary)] py-2.5 pr-2 pl-4 text-sm text-[var(--background-elevated)] shadow-lg"
          >
            <span className="min-w-0 flex-1">{toast.message}</span>
            {toast.action ? (
              <button
                type="button"
                onClick={() => {
                  const action = toast.action;
                  setToast(null);
                  void action?.onSelect();
                }}
                className="shrink-0 cursor-pointer rounded-lg px-2 py-1 font-medium underline-offset-2 hover:underline"
              >
                {toast.action.label}
              </button>
            ) : null}
            <button
              type="button"
              aria-label="Fermer"
              onClick={() => setToast(null)}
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
