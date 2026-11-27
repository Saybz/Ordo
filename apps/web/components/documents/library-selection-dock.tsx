'use client';

import {
  CheckSquare,
  Copy,
  Download,
  FolderInput,
  Mail,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { createPortal } from 'react-dom';
import { useToastPreferTop } from '@/components/ui/toast-provider';
import { useIsClient } from '@/lib/use-is-client';

type LibrarySelectionDockProps = {
  count: number;
  pending: boolean;
  onExit: () => void;
  onMove: () => void;
  onCopy: () => void;
  onSend?: () => void;
  onShare?: () => void;
  onDownload: () => void;
  onDelete: () => void;
};

/**
 * Dock actions groupées — portail `body` (comme triage Non lus).
 * Toast en haut tant qu’il est monté.
 */
export function LibrarySelectionDock({
  count,
  pending,
  onExit,
  onMove,
  onCopy,
  onSend,
  onShare,
  onDownload,
  onDelete,
}: LibrarySelectionDockProps) {
  const mounted = useIsClient();
  useToastPreferTop();
  if (!mounted) return null;

  const disabled = pending || count === 0;
  const extra = (onSend ? 1 : 0) + (onShare ? 1 : 0);
  const cols =
    extra === 2 ? 'grid-cols-6' : extra === 1 ? 'grid-cols-5' : 'grid-cols-4';

  return createPortal(
    <div
      role="toolbar"
      aria-label="Actions sur la sélection"
      className="pointer-events-none fixed inset-x-3 z-[55] mx-auto flex max-w-lg flex-col gap-2 bottom-[calc(env(safe-area-inset-bottom)+5.75rem)] md:inset-x-0 md:bottom-6 md:left-1/2 md:max-w-xl md:-translate-x-1/2"
    >
      <div className="pointer-events-auto flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)]/95 px-3 py-2 shadow-lg backdrop-blur">
        <p className="min-w-0 truncate text-sm font-medium text-[var(--text-primary)]">
          <CheckSquare
            aria-hidden
            className="mr-1.5 inline h-4 w-4 text-[var(--text-brand)]"
            strokeWidth={1.75}
          />
          {count === 0
            ? 'Aucun document'
            : count === 1
              ? '1 document'
              : `${count} documents`}
        </p>
        <button
          type="button"
          onClick={onExit}
          disabled={pending}
          aria-label="Quitter la sélection"
          className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] hover:text-[var(--text-primary)] disabled:opacity-60"
        >
          <X aria-hidden className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>
      <div
        className={`pointer-events-auto grid ${cols} gap-1 rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)]/95 p-2 shadow-lg backdrop-blur`}
      >
        <DockAction
          label="Déplacer"
          disabled={disabled}
          onClick={onMove}
          icon={
            <FolderInput aria-hidden className="h-4 w-4" strokeWidth={1.75} />
          }
        />
        <DockAction
          label="Copier"
          disabled={disabled}
          onClick={onCopy}
          icon={<Copy aria-hidden className="h-4 w-4" strokeWidth={1.75} />}
        />
        {onSend ? (
          <DockAction
            label="Envoyer"
            disabled={disabled}
            onClick={onSend}
            icon={<Mail aria-hidden className="h-4 w-4" strokeWidth={1.75} />}
          />
        ) : null}
        {onShare ? (
          <DockAction
            label="Partager"
            disabled={disabled}
            onClick={onShare}
            icon={<Share2 aria-hidden className="h-4 w-4" strokeWidth={1.75} />}
          />
        ) : null}
        <DockAction
          label="Télécharger"
          disabled={disabled}
          onClick={onDownload}
          icon={<Download aria-hidden className="h-4 w-4" strokeWidth={1.75} />}
        />
        <DockAction
          label="Supprimer"
          disabled={disabled}
          onClick={onDelete}
          tone="danger"
          icon={<Trash2 aria-hidden className="h-4 w-4" strokeWidth={1.75} />}
        />
      </div>
    </div>,
    document.body,
  );
}

function DockAction({
  label,
  icon,
  onClick,
  disabled,
  tone = 'default',
}: {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  disabled: boolean;
  tone?: 'default' | 'danger';
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-medium disabled:cursor-not-allowed disabled:opacity-50 md:h-10 md:flex-row md:gap-1 md:text-xs ${
        tone === 'danger'
          ? 'text-[var(--status-error)] hover:bg-[var(--status-error-subtle)]'
          : 'text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]'
      }`}
    >
      {icon}
      <span className="truncate">{label}</span>
    </button>
  );
}
