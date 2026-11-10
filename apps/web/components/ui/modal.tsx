'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useIsClient } from '@/lib/use-is-client';

type ModalProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Actions hors scroll (évite qu’un sticky recouvre le contenu, ex. nouveau dossier). */
  footer?: ReactNode;
};

/**
 * Dialog plein viewport + panneau centré (grid).
 * Évite `display:flex` / `left:50%`+translate sur le `<dialog>` lui-même,
 * qui décale la boîte hors écran (surtout mobile / Safari).
 */
export function Modal({ open, title, onClose, children, footer }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const mounted = useIsClient();
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      returnFocusRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      dialog.showModal();
      const heading = dialog.querySelector<HTMLElement>('h2');
      heading?.focus();
    }
    if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, mounted]);

  useEffect(() => {
    if (open) return;
    const el = returnFocusRef.current;
    returnFocusRef.current = null;
    if (el && document.contains(el)) {
      el.focus();
    }
  }, [open]);

  if (!mounted) return null;

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      className="ordo-modal fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none border-0 bg-transparent p-4 open:grid open:place-items-center"
    >
      <div
        role="document"
        className="ordo-modal-panel flex max-h-[calc(100dvh-2rem)] w-full max-w-[28rem] flex-col overflow-hidden rounded-3xl border border-[var(--border-default)] bg-[var(--background-elevated)] shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--border-default)] px-5 py-4 sm:px-6">
          <h2
            id={titleId}
            tabIndex={-1}
            className="text-lg font-semibold text-[var(--text-primary)] outline-none"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--text-tertiary)] hover:bg-[var(--background-subtle)] hover:text-[var(--text-primary)]"
          >
            <span aria-hidden className="text-lg leading-none">
              ×
            </span>
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
          {children}
        </div>
        {footer ? (
          <div className="flex shrink-0 justify-end gap-2 border-t border-[var(--border-default)] bg-[var(--background-elevated)] px-5 py-3 sm:px-6">
            {footer}
          </div>
        ) : null}
      </div>
    </dialog>,
    document.body,
  );
}
