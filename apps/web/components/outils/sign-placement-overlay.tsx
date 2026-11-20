'use client';

import { useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Plus, Trash2, X } from 'lucide-react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { SignaturePlacement } from '@ordo/shared-types';
import {
  defaultPlacement,
  SignPlacementCanvas,
} from '@/components/outils/sign-placement-canvas';
import { OrdoLoader } from '@/components/ui/ordo-loader';
import { useIsClient } from '@/lib/use-is-client';

type SignPlacementOverlayProps = {
  open: boolean;
  title: string;
  pdf: PDFDocumentProxy | null;
  page: number;
  pageCount: number;
  onPage: (page: number) => void;
  signatureUrl: string | null;
  aspect: number;
  placements: SignaturePlacement[];
  activeIndex: number | null;
  onPlacementsChange: (next: SignaturePlacement[]) => void;
  onActiveIndexChange: (index: number | null) => void;
  pending: boolean;
  onClose: () => void;
  onConfirm: () => void;
};

const btnPrimary =
  'inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--action-primary)] px-4 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60';

const btnSecondary =
  'inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] disabled:opacity-60';

const btnFloat =
  'inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50';

/** Placement Signature en plein viewport — plusieurs poses / pages. */
export function SignPlacementOverlay({
  open,
  title,
  pdf,
  page,
  pageCount,
  onPage,
  signatureUrl,
  aspect,
  placements,
  activeIndex,
  onPlacementsChange,
  onActiveIndexChange,
  pending,
  onClose,
  onConfirm,
}: SignPlacementOverlayProps) {
  const mounted = useIsClient();
  const titleId = useId();
  const onThisPage = placements.filter((p) => p.page === page).length;

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const addOnPage = () => {
    const next = defaultPlacement(page, aspect, onThisPage);
    const list = [...placements, next];
    onPlacementsChange(list);
    onActiveIndexChange(list.length - 1);
  };

  const removeActive = () => {
    if (activeIndex == null) return;
    const list = placements.filter((_, i) => i !== activeIndex);
    onPlacementsChange(list);
    onActiveIndexChange(
      list.length > 0 ? Math.min(activeIndex, list.length - 1) : null,
    );
  };

  if (!mounted || !open) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-[70] flex h-dvh w-screen flex-col bg-[var(--background-default)]"
    >
      <header className="flex shrink-0 items-center gap-2 border-b border-[var(--border-default)] px-3 py-2.5 pt-[max(0.65rem,env(safe-area-inset-top))] sm:gap-3 sm:px-5">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]"
        >
          <X className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        </button>
        <div className="min-w-0 flex-1">
          <h2
            id={titleId}
            className="truncate text-sm font-semibold text-[var(--text-primary)] sm:text-base"
          >
            Placer la Signature
          </h2>
          <p className="truncate text-xs text-[var(--text-secondary)]">
            {title}
            {placements.length > 0
              ? ` · ${placements.length} pose${placements.length > 1 ? 's' : ''}`
              : ''}
          </p>
        </div>
        {pageCount > 1 ? (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              className={btnSecondary}
              disabled={page <= 1}
              aria-label="Page précédente"
              onClick={() => onPage(Math.max(1, page - 1))}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
            </button>
            <span className="min-w-[3.5rem] text-center text-xs text-[var(--text-secondary)] sm:text-sm">
              {page} / {pageCount}
            </span>
            <button
              type="button"
              className={btnSecondary}
              disabled={page >= pageCount}
              aria-label="Page suivante"
              onClick={() => onPage(Math.min(pageCount, page + 1))}
            >
              <ChevronRight className="h-4 w-4" aria-hidden />
            </button>
          </div>
        ) : null}
      </header>

      <div className="relative min-h-0 flex-1">
        <div className="h-full overflow-auto bg-[var(--background-subtle)] px-3 py-4 pb-24 sm:px-6 sm:py-6 sm:pb-28">
          {!pdf ? (
            <div className="flex h-full min-h-[12rem] items-center justify-center">
              <OrdoLoader />
            </div>
          ) : (
            <div className="mx-auto w-full max-w-4xl">
              <div className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-white shadow-sm">
                <SignPlacementCanvas
                  pdf={pdf}
                  page={page}
                  signatureUrl={signatureUrl}
                  aspect={aspect}
                  placements={placements}
                  activeIndex={activeIndex}
                  onSelect={onActiveIndexChange}
                  onMove={(index, next) => {
                    const list = placements.map((p, i) =>
                      i === index ? next : p,
                    );
                    onPlacementsChange(list);
                  }}
                  fillWidth
                />
              </div>
            </div>
          )}
        </div>

        {/* Barre d’outils flottante : toujours visible au-dessus du pied. */}
        <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center px-3 sm:bottom-4">
          <div
            role="toolbar"
            aria-label="Poses de signature"
            className="pointer-events-auto flex max-w-full items-center gap-1 rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)]/95 p-1.5 shadow-[0_8px_24px_rgb(60_50_40/0.14)] backdrop-blur-md"
          >
            <button
              type="button"
              className={`${btnFloat} bg-[var(--action-primary)] text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)]`}
              onClick={addOnPage}
              disabled={!pdf || placements.length >= 40}
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden />
              <span className="whitespace-nowrap">Ajouter ici</span>
            </button>
            <button
              type="button"
              className={`${btnFloat} text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] hover:text-[var(--status-error)]`}
              onClick={removeActive}
              disabled={activeIndex == null}
              aria-label="Retirer la pose sélectionnée"
              title="Retirer"
            >
              <Trash2 className="h-4 w-4 shrink-0" aria-hidden />
              <span className="hidden whitespace-nowrap sm:inline">
                Retirer
              </span>
            </button>
          </div>
        </div>
      </div>

      <footer className="flex shrink-0 flex-col gap-2 border-t border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="hidden text-xs text-[var(--text-tertiary)] sm:block">
          {onThisPage === 0
            ? 'Ajoutez une Signature sur cette page, ou changez de page.'
            : 'Glissez · redimensionnez aux coins · plusieurs pages possibles.'}
        </p>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button type="button" className={btnSecondary} onClick={onClose}>
            Retour
          </button>
          <button
            type="button"
            className={btnPrimary}
            disabled={pending || placements.length === 0 || !pdf}
            onClick={onConfirm}
          >
            {pending ? 'Création…' : 'Créer le document signé'}
          </button>
        </div>
      </footer>
    </div>,
    document.body,
  );
}
