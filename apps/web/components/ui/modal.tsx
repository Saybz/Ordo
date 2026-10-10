'use client';

import { useEffect, useRef, type ReactNode } from 'react';

type ModalProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
};

export function Modal({ open, title, onClose, children }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={onClose}
      className="fixed top-1/2 left-1/2 w-[min(100%-2rem,28rem)] -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-[var(--border-default)] bg-[var(--background-elevated)] p-0 shadow-lg backdrop:bg-black/40 open:flex open:flex-col"
    >
      <div className="border-b border-[var(--border-default)] px-6 py-4">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">
          {title}
        </h2>
      </div>
      <div className="px-6 py-4">{children}</div>
    </dialog>
  );
}
