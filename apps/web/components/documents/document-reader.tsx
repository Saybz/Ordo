'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Minus, Plus, X } from 'lucide-react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import {
  clampZoom,
  liftTransform,
  readingFrameWidth,
  stepZoom,
  type SheetBox,
} from '@/lib/document-preview';
import { PdfCanvas } from '@/components/documents/pdf-canvas';
import { PageStack } from '@/components/documents/page-stack';

const LIFT_IN = 'transform 240ms cubic-bezier(0.2, 0, 0, 1)';
const LIFT_OUT = 'transform 160ms cubic-bezier(0.4, 0, 1, 1)';

type DocumentReaderProps = {
  title: string;
  page: number;
  pageCount: number;
  onPage: (page: number) => void;
  onClose: (page: number) => void;
  pdf: PDFDocumentProxy | null;
  imageSrc: string | null;
  origin: SheetBox;
  /** Copie de la feuille déjà dessinée. L'animation ne relance pas pdf.js. */
  snapshot: HTMLCanvasElement | null;
};

export function DocumentReader({
  title,
  page,
  pageCount,
  onPage,
  onClose,
  pdf,
  imageSrc,
  origin,
  snapshot,
}: DocumentReaderProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const snapRef = useRef<HTMLCanvasElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const finished = useRef(false);
  const openedPage = useRef(page);
  const zoomRef = useRef(1);
  const gesture = useRef<number | null>(null);
  const pinch = useRef<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const [upgrade, setUpgrade] = useState(
    () =>
      snapshot == null ||
      (window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
        readingFrameWidth(origin.width, window.innerWidth) > origin.width + 1),
  );
  const [sharp, setSharp] = useState(false);
  const [phase, setPhase] = useState<'start' | 'in' | 'settled' | 'out'>(
    'start',
  );
  const [shift, setShift] = useState({ x: 0, y: 0, scale: 1 });
  const [jump, setJump] = useState(0);
  const [target, setTarget] = useState<number | null>(null);
  const targetRef = useRef<number | null>(null);
  const stacked = useRef(false);
  const jumpTo = useRef<(next: number) => void>(() => {});
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const frameWidth = readingFrameWidth(origin.width, window.innerWidth);
  const samePixels = frameWidth <= origin.width + 1;
  const markSharp = useCallback(() => setSharp(true), []);
  const closeAction = useRef<() => void>(() => {});

  useLayoutEffect(() => {
    const shell = document.querySelector('[data-shell]');
    if (shell instanceof HTMLElement) {
      shell.style.filter = 'blur(6px)';
      shell.setAttribute('inert', '');
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const paper = paperRef.current;
    const snap = snapRef.current;
    if (snapshot && snap) {
      snap.width = snapshot.width;
      snap.height = snapshot.height;
      snap.getContext('2d')?.drawImage(snapshot, 0, 0);
    }
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    let frame = 0;
    let timer = 0;
    if (paper && !reduced) {
      const move = liftTransform(origin, paper.getBoundingClientRect());
      setShift(move);
      // Le délai part après le premier cadre. Sinon un fil occupé (pdf.js)
      // laisse la vue bloquée entre le départ et la pile de pages.
      frame = requestAnimationFrame(() => {
        setPhase('in');
        timer = window.setTimeout(() => {
          setPhase((current) => (current === 'in' ? 'settled' : current));
          if (!samePixels) setUpgrade(true);
        }, 280);
      });
    } else {
      setPhase('settled');
    }

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      if (shell instanceof HTMLElement) shell.style.filter = '';
      shell?.removeAttribute('inert');
      document.body.style.overflow = previous;
    };
  }, [origin, samePixels, snapshot]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') closeAction.current();
      if (phaseRef.current !== 'settled') return;
      const current = targetRef.current ?? page;
      if (event.key === 'ArrowLeft' && current > 1) jumpTo.current(current - 1);
      if (event.key === 'ArrowRight' && current < pageCount) {
        jumpTo.current(current + 1);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onPage, page, pageCount]);

  useEffect(() => {
    const stage = stageRef.current;
    const surface = paperRef.current;
    if (!stage || !surface) return;
    const sheet: HTMLDivElement = surface;
    let wheelTimer = 0;

    function commit(next: number) {
      gesture.current = null;
      pinch.current = null;
      if (Math.abs(next - zoomRef.current) < 0.01) {
        sheet.style.transform = '';
        return;
      }
      zoomRef.current = next;
      setZoom(next);
      setUpgrade(true);
    }

    function span(touches: TouchList): number | null {
      const a = touches[0];
      const b = touches[1];
      if (!a || !b) return null;
      return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    }

    function onTouchMove(event: TouchEvent) {
      if (phaseRef.current !== 'settled') return;
      if (event.touches.length !== 2) {
        pinch.current = null;
        return;
      }
      event.preventDefault();
      const nextSpan = span(event.touches);
      if (nextSpan === null) return;
      const previous = pinch.current;
      pinch.current = nextSpan;
      if (previous === null || previous === 0) return;
      const next = clampZoom(
        (gesture.current ?? zoomRef.current) * (nextSpan / previous),
      );
      gesture.current = next;
      sheet.style.transformOrigin = 'center top';
      sheet.style.transform = `translate3d(0, 0, 0) scale(${next / zoomRef.current})`;
    }

    function onTouchEnd() {
      if (gesture.current == null) return;
      commit(gesture.current);
    }

    function onWheel(event: WheelEvent) {
      if (!event.ctrlKey && !event.metaKey) return;
      if (phaseRef.current !== 'settled') return;
      event.preventDefault();
      const ratio = event.deltaY < 0 ? 1.06 : 0.94;
      const next = clampZoom((gesture.current ?? zoomRef.current) * ratio);
      gesture.current = next;
      sheet.style.transformOrigin = 'center top';
      sheet.style.transform = `translate3d(0, 0, 0) scale(${next / zoomRef.current})`;
      window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => commit(next), 120);
    }

    stage.addEventListener('touchmove', onTouchMove, { passive: false });
    stage.addEventListener('touchend', onTouchEnd);
    stage.addEventListener('touchcancel', onTouchEnd);
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      window.clearTimeout(wheelTimer);
      stage.removeEventListener('touchmove', onTouchMove);
      stage.removeEventListener('touchend', onTouchEnd);
      stage.removeEventListener('touchcancel', onTouchEnd);
      stage.removeEventListener('wheel', onWheel);
    };
  }, []);

  useLayoutEffect(() => {
    const paper = paperRef.current;
    if (!paper || phaseRef.current !== 'settled') return;
    paper.style.transition = 'none';
    paper.style.transform = '';
  }, [zoom]);

  closeAction.current = beginClose;
  targetRef.current = target;
  const focus = target ?? page;
  jumpTo.current = (next: number) => {
    if (phaseRef.current !== 'settled' || next === focus) return;
    setTarget(next);
    setJump((value) => value + 1);
    window.setTimeout(() => {
      setTarget((current) => (current === next ? null : current));
    }, 450);
    onPage(next);
  };

  function finish() {
    if (finished.current) return;
    finished.current = true;
    document.querySelector('[data-shell]')?.removeAttribute('inert');
    onClose(focus);
  }

  function onBackdropClick(event: ReactMouseEvent<HTMLDivElement>) {
    if (phaseRef.current === 'out') return;
    const paper = paperRef.current;
    if (paper?.contains(event.target as Node)) return;
    if (window.getSelection()?.toString()) return;
    beginClose();
  }

  function beginClose() {
    const paper = paperRef.current;
    if (!paper || phaseRef.current === 'out' || finished.current) return;
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    if (reduced || phaseRef.current === 'start') {
      finish();
      return;
    }
    if (pageCount > 1 && phaseRef.current === 'settled') {
      setPhase('out');
      window.setTimeout(finish, 180);
      return;
    }
    const live = (
      document.querySelector(`[data-fiche-page="${page}"]`) ??
      document.querySelector('[data-sheet-page]')
    )?.getBoundingClientRect();
    const target = live && live.width > 1 ? live : origin;
    setShift(liftTransform(target, paper.getBoundingClientRect()));
    setPhase('out');
    window.setTimeout(finish, 180);
  }

  function changeZoom(direction: 1 | -1) {
    if (phaseRef.current !== 'settled') return;
    const next = stepZoom(zoomRef.current, direction);
    if (next === zoomRef.current) return;
    zoomRef.current = next;
    setZoom(next);
    setUpgrade(true);
  }

  const paged = pageCount > 1;
  const canStack = pdf != null && paged && imageSrc == null;
  if (phase === 'settled' && canStack) stacked.current = true;
  const stackView = stacked.current && phase !== 'start' && phase !== 'in';
  const showSharp =
    pdf != null &&
    (snapshot == null ||
      (upgrade && (page !== openedPage.current || !samePixels || zoom !== 1)));

  return createPortal(
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Lecture, ${title}`}
      className="fixed inset-0 z-50 flex flex-col"
    >
      <div
        className={`absolute inset-0 transition-opacity ${
          phase === 'start' || phase === 'out'
            ? 'opacity-0 duration-150'
            : 'opacity-100 duration-200'
        }`}
        style={{ background: 'rgba(60, 50, 40, 0.4)' }}
      />
      <div
        className={`relative z-10 flex items-center gap-2 border-b border-[var(--border-default)] bg-[var(--background-elevated)] px-3 py-2 transition-opacity ${
          phase === 'start' || phase === 'out'
            ? 'opacity-0 duration-150'
            : 'opacity-100 duration-200'
        }`}
      >
        <IconButton
          ref={closeRef}
          label="Fermer la lecture"
          onClick={beginClose}
        >
          <X className="h-5 w-5" strokeWidth={1.75} />
        </IconButton>
        <p className="min-w-0 flex-1 truncate text-sm font-medium text-[var(--text-primary)]">
          {title}
          {paged ? (
            <span className="font-normal text-[var(--text-tertiary)]">
              {' '}
              · {focus} / {pageCount}
            </span>
          ) : null}
        </p>
        <IconButton
          label="Réduire"
          onClick={() => changeZoom(-1)}
          disabled={zoom <= 1}
        >
          <Minus className="h-5 w-5" strokeWidth={1.75} />
        </IconButton>
        <IconButton
          label="Agrandir"
          onClick={() => changeZoom(1)}
          disabled={zoom >= 4}
        >
          <Plus className="h-5 w-5" strokeWidth={1.75} />
        </IconButton>
      </div>

      <div className="relative z-0 min-h-0 flex-1">
        <div
          ref={stageRef}
          onClick={onBackdropClick}
          className={`absolute inset-0 px-4 pt-2 touch-pan-x touch-pan-y ${
            phase === 'settled' || stackView
              ? 'overflow-auto'
              : 'overflow-visible'
          } ${paged ? 'pb-14' : 'pb-[env(safe-area-inset-bottom)]'}`}
        >
          <div
            ref={paperRef}
            className={`relative mx-auto ${
              stackView
                ? phase === 'out'
                  ? 'opacity-0 transition-opacity duration-150'
                  : ''
                : 'bg-white shadow-[0_18px_50px_rgba(60,50,40,0.22),0_0_0_1px_rgba(26,25,23,0.08)]'
            }`}
            style={{
              width: frameWidth * zoom,
              transformOrigin: 'center center',
              transform:
                !stackView && (phase === 'start' || phase === 'out')
                  ? `translate3d(${shift.x}px, ${shift.y}px, 0) scale(${shift.scale})`
                  : undefined,
              transition: stackView
                ? undefined
                : phase === 'in'
                  ? LIFT_IN
                  : phase === 'out'
                    ? LIFT_OUT
                    : undefined,
              willChange:
                !stackView && (phase === 'in' || phase === 'out')
                  ? 'transform'
                  : undefined,
            }}
          >
            {imageSrc ? (
              // Blob déjà en mémoire. Le zoom change la largeur, pas un filtre.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imageSrc} alt={title} className="block h-auto w-full" />
            ) : stackView && pdf ? (
              <PageStack
                pdf={pdf}
                pageCount={pageCount}
                focusPage={focus}
                jump={jump}
                selectable
                poster={
                  snapshot
                    ? { page: openedPage.current, canvas: snapshot }
                    : null
                }
                rootMargin="0px"
                scrollClass="scroll-mt-3"
                onVisiblePage={(next) => {
                  if (targetRef.current !== null || next === page) return;
                  onPage(next);
                }}
              />
            ) : (
              <>
                {snapshot && !sharp ? (
                  <canvas
                    ref={snapRef}
                    aria-hidden
                    className="block h-auto w-full"
                  />
                ) : null}
                {showSharp && pdf ? (
                  <div
                    className={
                      sharp || !snapshot ? undefined : 'absolute inset-0'
                    }
                  >
                    <PdfCanvas
                      pdf={pdf}
                      page={page}
                      selectable={phase === 'settled'}
                      onDrawn={markSharp}
                    />
                  </div>
                ) : null}
                {!snapshot && !showSharp ? (
                  <div className="h-[70vh] bg-white" />
                ) : null}
              </>
            )}
          </div>
        </div>
        {paged ? (
          <div
            className={`pointer-events-none absolute inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-10 transition-opacity ${
              phase === 'start' || phase === 'out'
                ? 'opacity-0 duration-150'
                : 'opacity-100 duration-200'
            }`}
          >
            <PageBar
              page={focus}
              pageCount={pageCount}
              compact
              onPage={(next) => {
                if (next !== openedPage.current) setUpgrade(true);
                jumpTo.current(next);
              }}
              className="pointer-events-auto mx-auto w-fit rounded-full bg-[var(--background-elevated)] shadow-sm"
            />
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}

export function PageBar({
  page,
  pageCount,
  onPage,
  compact = false,
  className = '',
}: {
  page: number;
  pageCount: number;
  onPage: (page: number) => void;
  compact?: boolean;
  className?: string;
}) {
  const icon = compact ? 'h-3 w-3 md:h-3.5 md:w-3.5' : 'h-5 w-5';
  return (
    <div
      className={`flex items-center justify-center ${
        compact ? 'gap-0.5 px-1 py-0.5' : 'gap-3 px-4 py-3'
      } ${className}`}
    >
      <IconButton
        label="Page précédente"
        disabled={page <= 1}
        size={compact ? 'sm' : 'md'}
        onClick={() => onPage(page - 1)}
      >
        <ChevronLeft className={icon} strokeWidth={1.75} />
      </IconButton>
      <p
        className={`text-center font-medium text-[var(--text-primary)] ${
          compact ? 'min-w-9 text-xs' : 'min-w-16 text-sm'
        }`}
      >
        {page} / {pageCount}
      </p>
      <IconButton
        label="Page suivante"
        disabled={page >= pageCount}
        size={compact ? 'sm' : 'md'}
        onClick={() => onPage(page + 1)}
      >
        <ChevronRight className={icon} strokeWidth={1.75} />
      </IconButton>
    </div>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  children,
  ref,
  size = 'md',
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
  ref?: Ref<HTMLButtonElement>;
  size?: 'md' | 'sm';
}) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex cursor-pointer items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-brand)] disabled:cursor-not-allowed disabled:opacity-40 ${
        size === 'sm'
          ? 'h-6 w-6 rounded-full md:h-7 md:w-7'
          : 'h-10 w-10 rounded-xl'
      }`}
    >
      {children}
    </button>
  );
}
