'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

type ModalProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
};

/**
 * Dialog plein viewport + panneau centré (grid).
 * Évite `display:flex` / `left:50%`+translate sur le `<dialog>` lui-même,
 * qui décale la boîte hors écran (surtout mobile / Safari).
 */
export function Modal({ open, title, onClose, children }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [mounted, setMounted] = useState(false);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      returnFocusRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      dialog.showModal();
      // showModal pose déjà le focus dans le dialog ; on privilégie le titre.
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
        className="ordo-modal-panel flex w-full max-w-[28rem] flex-col rounded-3xl border border-[var(--border-default)] bg-[var(--background-elevated)] shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-default)] px-6 py-4">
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
        <div className="px-6 py-4">{children}</div>
      </div>
    </dialog>,
    document.body,
  );
}
