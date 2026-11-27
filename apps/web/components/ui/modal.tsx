'use client';

import {
  useEffect,
  useId,
  useRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { useRegisterModalOpen } from '@/lib/modal-open';
import { useIsClient } from '@/lib/use-is-client';

type ModalProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Actions hors scroll (évite qu’un sticky recouvre le contenu, ex. nouveau dossier). */
  footer?: ReactNode;
  /**
   * Focus à l’ouverture (ex. premier champ). Sinon le titre.
   * Évite qu’Espace scrolle / active un bouton hors champ.
   */
  initialFocusRef?: RefObject<HTMLElement | null>;
};

/**
 * Dialog plein viewport + panneau centré (grid).
 * Évite `display:flex` / `left:50%`+translate sur le `<dialog>` lui-même,
 * qui décale la boîte hors écran (surtout mobile / Safari).
 */
export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
  initialFocusRef,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const mounted = useIsClient();
  const returnFocusRef = useRef<HTMLElement | null>(null);
  /** Fond : fermer seulement sur un vrai clic (pas un drag depuis le panneau). */
  const backdropPointer = useRef<{
    x: number;
    y: number;
    onBackdrop: boolean;
  } | null>(null);
  /** Ignore le clic fantôme qui ouvre puis referme tout de suite (menu / dock). */
  const openedAtRef = useRef(0);

  useRegisterModalOpen(open && mounted);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      returnFocusRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      dialog.showModal();
      openedAtRef.current = Date.now();
      const preferred = initialFocusRef?.current;
      if (preferred) {
        preferred.focus();
      } else {
        const heading = dialog.querySelector<HTMLElement>('h2');
        heading?.focus();
      }
    }
    if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, mounted, initialFocusRef]);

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
      // Pas de onClose→onClose : l’événement natif part aussi au démontage
      // (Strict Mode) et refermait la modale immédiatement.
      onPointerDown={(event) => {
        backdropPointer.current = {
          x: event.clientX,
          y: event.clientY,
          onBackdrop: event.target === dialogRef.current,
        };
      }}
      onPointerUp={(event) => {
        const start = backdropPointer.current;
        backdropPointer.current = null;
        if (!start?.onBackdrop) return;
        if (event.target !== dialogRef.current) return;
        if (Date.now() - openedAtRef.current < 400) return;
        const moved = Math.hypot(
          event.clientX - start.x,
          event.clientY - start.y,
        );
        // Seuil : un drag (resize champ, sélection texte…) ne ferme pas.
        if (moved < 6) onClose();
      }}
      className="ordo-modal fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none border-0 bg-transparent p-4 open:grid open:place-items-center"
    >
      <div
        role="document"
        className="ordo-modal-panel flex max-h-[calc(100dvh-2rem)] w-full max-w-[28rem] flex-col overflow-hidden rounded-3xl border border-[var(--border-default)] bg-[var(--background-elevated)] shadow-lg"
        onPointerDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          // Laisse Espace / flèches aux champs ; évite les capteurs DnD / listbox.
          const t = e.target;
          if (
            t instanceof HTMLInputElement ||
            t instanceof HTMLTextAreaElement ||
            t instanceof HTMLSelectElement
          ) {
            e.stopPropagation();
          }
        }}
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
