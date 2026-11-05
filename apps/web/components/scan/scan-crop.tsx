'use client';

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { RotateCw } from 'lucide-react';
import {
  clampCrop,
  DOCUMENT_PREVIEW_FILTER,
  fitContainSize,
  fullCrop,
  previewDataUrl,
  rotateImage90Cw,
  sourcePixelSize,
  suggestedCrop,
  type CropRect,
  type ScanEnhance,
  type ScanImageSource,
} from '@/lib/scan/image';
import { useIsClient } from '@/lib/use-is-client';

type ScanCropProps = {
  image: HTMLImageElement;
  onConfirm: (
    crop: CropRect,
    enhance: ScanEnhance,
    source: ScanImageSource,
  ) => void;
  onCancel: () => void;
};

type Corner = 'nw' | 'ne' | 'sw' | 'se';
type Edge = 'n' | 'e' | 's' | 'w';

type DragMode =
  | { kind: 'move'; startX: number; startY: number; origin: CropRect }
  | {
      kind: 'corner';
      corner: Corner;
      startX: number;
      startY: number;
      origin: CropRect;
    }
  | {
      kind: 'edge';
      edge: Edge;
      startX: number;
      startY: number;
      origin: CropRect;
    }
  | null;

type LoupeState = {
  fx: number;
  fy: number;
  clientX: number;
  clientY: number;
};

const LOUPE_SIZE = 112;
const LOUPE_ZOOM = 2.4;

function resizeFromOrigin(
  origin: CropRect,
  fx: number,
  fy: number,
  mode: Exclude<DragMode, null>,
): CropRect {
  if (mode.kind === 'move') {
    const dx = fx - mode.startX;
    const dy = fy - mode.startY;
    return clampCrop({
      x: origin.x + dx,
      y: origin.y + dy,
      w: origin.w,
      h: origin.h,
    });
  }

  let x1 = origin.x;
  let y1 = origin.y;
  let x2 = origin.x + origin.w;
  let y2 = origin.y + origin.h;

  if (mode.kind === 'corner') {
    if (mode.corner === 'nw') {
      x1 = fx;
      y1 = fy;
    } else if (mode.corner === 'ne') {
      x2 = fx;
      y1 = fy;
    } else if (mode.corner === 'sw') {
      x1 = fx;
      y2 = fy;
    } else {
      x2 = fx;
      y2 = fy;
    }
  } else if (mode.edge === 'n') {
    y1 = fy;
  } else if (mode.edge === 's') {
    y2 = fy;
  } else if (mode.edge === 'w') {
    x1 = fx;
  } else {
    x2 = fx;
  }

  const x = Math.min(x1, x2);
  const y = Math.min(y1, y2);
  return clampCrop({
    x,
    y,
    w: Math.abs(x2 - x1),
    h: Math.abs(y2 - y1),
  });
}

function loupeFocus(
  crop: CropRect,
  mode: Exclude<DragMode, null>,
): {
  fx: number;
  fy: number;
} {
  if (mode.kind === 'move') {
    return { fx: crop.x + crop.w / 2, fy: crop.y + crop.h / 2 };
  }
  if (mode.kind === 'corner') {
    if (mode.corner === 'nw') return { fx: crop.x, fy: crop.y };
    if (mode.corner === 'ne') return { fx: crop.x + crop.w, fy: crop.y };
    if (mode.corner === 'sw') return { fx: crop.x, fy: crop.y + crop.h };
    return { fx: crop.x + crop.w, fy: crop.y + crop.h };
  }
  if (mode.edge === 'n') return { fx: crop.x + crop.w / 2, fy: crop.y };
  if (mode.edge === 's')
    return { fx: crop.x + crop.w / 2, fy: crop.y + crop.h };
  if (mode.edge === 'w') return { fx: crop.x, fy: crop.y + crop.h / 2 };
  return { fx: crop.x + crop.w, fy: crop.y + crop.h / 2 };
}

/**
 * Recadrage plein viewport via portail (`document.body`).
 * Sans portail, `fixed` est piégé par `ordo-page-enter` (transform) :
 * le conteneur collapse → aperçu vide + boutons empilés.
 */
export function ScanCrop({ image, onConfirm, onCancel }: ScanCropProps) {
  const mounted = useIsClient();
  const titleId = useId();
  const hostRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragMode>(null);
  const [source, setSource] = useState<ScanImageSource>(image);
  const [previewSrc, setPreviewSrc] = useState(
    () => image.currentSrc || image.src,
  );
  const [crop, setCrop] = useState<CropRect>(() => suggestedCrop());
  const [enhance, setEnhance] = useState<ScanEnhance>('document');
  const [dragging, setDragging] = useState(false);
  const [loupe, setLoupe] = useState<LoupeState | null>(null);
  const [frameSize, setFrameSize] = useState({ width: 0, height: 0 });

  const { width: srcW, height: srcH } = sourcePixelSize(source);
  const aspect = srcW > 0 && srcH > 0 ? srcW / srcH : 1;

  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    /** Marge pour les poignées (h-11) qui dépassent du cadre. */
    const inset = 28;

    function measure() {
      const el = hostRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setFrameSize(
        fitContainSize(
          Math.max(0, rect.width - inset * 2),
          Math.max(0, rect.height - inset * 2),
          aspect,
        ),
      );
    }

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    return () => observer.disconnect();
  }, [aspect]);

  const clientToFrac = useCallback((clientX: number, clientY: number) => {
    const frame = frameRef.current;
    if (!frame) return { fx: 0, fy: 0 };
    const rect = frame.getBoundingClientRect();
    return {
      fx: (clientX - rect.left) / Math.max(rect.width, 1),
      fy: (clientY - rect.top) / Math.max(rect.height, 1),
    };
  }, []);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousTouchAction = document.body.style.touchAction;
    document.body.style.overflow = 'hidden';
    document.body.style.touchAction = 'none';
    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.touchAction = previousTouchAction;
    };
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onCancel();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onCancel]);

  useEffect(() => {
    function onMove(event: PointerEvent) {
      const mode = dragRef.current;
      if (!mode) return;
      event.preventDefault();
      const { fx, fy } = clientToFrac(event.clientX, event.clientY);
      const next = resizeFromOrigin(mode.origin, fx, fy, mode);
      setCrop(next);
      if (mode.kind !== 'move') {
        const focus = loupeFocus(next, mode);
        setLoupe({
          fx: focus.fx,
          fy: focus.fy,
          clientX: event.clientX,
          clientY: event.clientY,
        });
      }
    }

    function onUp() {
      dragRef.current = null;
      setDragging(false);
      setLoupe(null);
    }

    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [clientToFrac]);

  function beginDrag(event: ReactPointerEvent, mode: Exclude<DragMode, null>) {
    event.preventDefault();
    event.stopPropagation();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* Safari parfois refuse si déjà capturé. */
    }
    dragRef.current = mode;
    setDragging(true);
    if (mode.kind !== 'move') {
      const focus = loupeFocus(mode.origin, mode);
      setLoupe({
        fx: focus.fx,
        fy: focus.fy,
        clientX: event.clientX,
        clientY: event.clientY,
      });
    }
  }

  function rotateClockwise() {
    try {
      const next = rotateImage90Cw(source);
      setSource(next);
      setPreviewSrc(previewDataUrl(next));
      setCrop(suggestedCrop());
      setLoupe(null);
      dragRef.current = null;
      setDragging(false);
    } catch {
      /* Canvas / image vide : ignorer. */
    }
  }

  const showFrame =
    frameSize.width > 1 && frameSize.height > 1 && Boolean(previewSrc);

  if (!mounted) return null;

  const loupeStyle = loupePlacement(loupe);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-[70] flex h-dvh w-screen flex-col bg-[var(--background-default)] select-none touch-none overscroll-none"
      style={{ WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}
    >
      <header className="flex shrink-0 items-center gap-3 border-b border-[var(--border-default)] px-4 py-2.5 pt-[max(0.65rem,env(safe-area-inset-top))] md:px-6">
        <div className="min-w-0 flex-1">
          <h2
            id={titleId}
            className="text-sm font-semibold text-[var(--text-primary)] md:text-base"
          >
            Recadrer
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)] md:text-sm">
            Glissez les coins ou les bords pour ajuster le cadre.
          </p>
        </div>
        <button
          type="button"
          onClick={rotateClockwise}
          aria-label="Tourner de 90°"
          className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] hover:text-[var(--text-primary)]"
        >
          <RotateCw className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex h-10 shrink-0 cursor-pointer items-center rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]"
        >
          Annuler
        </button>
      </header>

      <div
        ref={hostRef}
        className="relative flex min-h-0 flex-1 items-center justify-center bg-[var(--background-subtle)] px-5 py-5 md:px-10 md:py-8"
        aria-busy={dragging || undefined}
      >
        {showFrame ? (
          <div
            ref={frameRef}
            className="relative touch-none overflow-hidden rounded-xl bg-black/80 shadow-sm select-none md:rounded-2xl"
            style={{
              width: frameSize.width,
              height: frameSize.height,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewSrc}
              alt="Page à recadrer"
              draggable={false}
              className="pointer-events-none absolute inset-0 h-full w-full object-fill select-none"
              style={{
                filter:
                  enhance === 'document' ? DOCUMENT_PREVIEW_FILTER : undefined,
              }}
            />
            <div
              className="absolute cursor-move border-2 border-[var(--action-primary)] bg-[var(--action-primary)]/15"
              style={{
                left: `${crop.x * 100}%`,
                top: `${crop.y * 100}%`,
                width: `${crop.w * 100}%`,
                height: `${crop.h * 100}%`,
                touchAction: 'none',
              }}
              onPointerDown={(e) => {
                const { fx, fy } = clientToFrac(e.clientX, e.clientY);
                beginDrag(e, {
                  kind: 'move',
                  startX: fx,
                  startY: fy,
                  origin: crop,
                });
              }}
            >
              {dragging ? <CropGrid /> : null}
              {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => (
                <Handle
                  key={corner}
                  label={`Coin ${corner}`}
                  className={
                    corner.includes('w')
                      ? corner.includes('n')
                        ? 'left-0 top-0 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize'
                        : 'bottom-0 left-0 -translate-x-1/2 translate-y-1/2 cursor-nesw-resize'
                      : corner.includes('n')
                        ? 'right-0 top-0 translate-x-1/2 -translate-y-1/2 cursor-nesw-resize'
                        : 'bottom-0 right-0 translate-x-1/2 translate-y-1/2 cursor-nwse-resize'
                  }
                  onPointerDown={(e) => {
                    const { fx, fy } = clientToFrac(e.clientX, e.clientY);
                    beginDrag(e, {
                      kind: 'corner',
                      corner,
                      startX: fx,
                      startY: fy,
                      origin: crop,
                    });
                  }}
                />
              ))}
              {(['n', 'e', 's', 'w'] as const).map((edge) => (
                <Handle
                  key={edge}
                  label={`Bord ${edge}`}
                  className={
                    edge === 'n'
                      ? 'left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 cursor-ns-resize'
                      : edge === 's'
                        ? 'bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 cursor-ns-resize'
                        : edge === 'w'
                          ? 'left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize'
                          : 'right-0 top-1/2 translate-x-1/2 -translate-y-1/2 cursor-ew-resize'
                  }
                  onPointerDown={(e) => {
                    const { fx, fy } = clientToFrac(e.clientX, e.clientY);
                    beginDrag(e, {
                      kind: 'edge',
                      edge,
                      startX: fx,
                      startY: fy,
                      origin: crop,
                    });
                  }}
                />
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-[var(--text-secondary)]">
            Préparation de l’aperçu…
          </p>
        )}

        {loupe && showFrame && loupeStyle ? (
          <div
            aria-hidden
            className="pointer-events-none fixed z-[80] overflow-hidden rounded-full border-2 border-[var(--background-elevated)] shadow-[0_8px_24px_rgb(40_30_20/0.28)]"
            style={{
              width: LOUPE_SIZE,
              height: LOUPE_SIZE,
              left: loupeStyle.left,
              top: loupeStyle.top,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewSrc}
              alt=""
              draggable={false}
              className="absolute max-w-none select-none"
              style={{
                width: frameSize.width * LOUPE_ZOOM,
                height: frameSize.height * LOUPE_ZOOM,
                left: LOUPE_SIZE / 2 - loupe.fx * frameSize.width * LOUPE_ZOOM,
                top: LOUPE_SIZE / 2 - loupe.fy * frameSize.height * LOUPE_ZOOM,
                filter:
                  enhance === 'document' ? DOCUMENT_PREVIEW_FILTER : undefined,
              }}
            />
            <span className="absolute inset-0 rounded-full ring-1 ring-inset ring-[var(--action-primary)]" />
            <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[var(--action-primary)] bg-[var(--background-elevated)]/80" />
          </div>
        ) : null}
      </div>

      <footer className="shrink-0 border-t border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-6">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-4">
          <EnhanceToggle value={enhance} onChange={setEnhance} />

          <div className="flex w-full gap-2 md:w-auto md:shrink-0">
            <button
              type="button"
              onClick={() => setCrop(fullCrop())}
              className="inline-flex h-11 min-w-0 flex-1 cursor-pointer items-center justify-center whitespace-nowrap rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] md:flex-none md:px-5"
            >
              Tout garder
            </button>
            <button
              type="button"
              disabled={!showFrame}
              onClick={() => onConfirm(clampCrop(crop), enhance, source)}
              className="inline-flex h-11 min-w-0 flex-[1.35] cursor-pointer items-center justify-center whitespace-nowrap rounded-xl bg-[var(--action-primary)] px-4 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50 md:min-w-[8.5rem] md:flex-none md:px-6"
            >
              Valider
            </button>
          </div>
        </div>
      </footer>
    </div>,
    document.body,
  );
}

function loupePlacement(
  loupe: LoupeState | null,
): { left: number; top: number } | null {
  if (!loupe || typeof window === 'undefined') return null;
  const gap = 28;
  let left = loupe.clientX - LOUPE_SIZE / 2;
  let top = loupe.clientY - LOUPE_SIZE - gap;
  if (top < gap) {
    top = loupe.clientY + gap;
  }
  left = Math.min(Math.max(gap, left), window.innerWidth - LOUPE_SIZE - gap);
  top = Math.min(Math.max(gap, top), window.innerHeight - LOUPE_SIZE - gap);
  return { left, top };
}

function CropGrid() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <span className="absolute top-1/3 right-0 left-0 h-px bg-[var(--background-elevated)]/55" />
      <span className="absolute top-2/3 right-0 left-0 h-px bg-[var(--background-elevated)]/55" />
      <span className="absolute top-0 bottom-0 left-1/3 w-px bg-[var(--background-elevated)]/55" />
      <span className="absolute top-0 bottom-0 left-2/3 w-px bg-[var(--background-elevated)]/55" />
    </div>
  );
}

function Handle({
  label,
  className,
  onPointerDown,
}: {
  label: string;
  className: string;
  onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`absolute flex h-11 w-11 items-center justify-center touch-none ${className}`}
      style={{ touchAction: 'none' }}
      onPointerDown={onPointerDown}
    >
      <span
        aria-hidden
        className="h-3.5 w-3.5 rounded-full border-2 border-[var(--action-primary)] bg-[var(--background-elevated)] shadow-sm"
      />
    </button>
  );
}

function EnhanceToggle({
  value,
  onChange,
}: {
  value: ScanEnhance;
  onChange: (next: ScanEnhance) => void;
}) {
  const documentActive = value === 'document';

  return (
    <div
      role="group"
      aria-label="Rendu"
      className="relative isolate flex w-full rounded-full border border-[var(--border-default)] bg-[var(--background-default)] p-0.5 md:w-auto"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0.5 left-0.5 z-0 w-[calc(50%-2px)] rounded-full bg-[var(--action-primary)] shadow-sm transition-transform duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
        style={{
          transform: documentActive
            ? 'translateX(calc(100% + 2px))'
            : 'translateX(0)',
        }}
      />
      <button
        type="button"
        aria-pressed={value === 'none'}
        onClick={() => onChange('none')}
        className={`relative z-10 inline-flex h-9 flex-1 cursor-pointer items-center justify-center rounded-full px-4 text-sm font-medium transition-colors duration-200 motion-reduce:transition-none md:min-w-[5.5rem] md:flex-none md:px-5 ${
          value === 'none'
            ? 'text-[var(--text-on-brand)]'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
        }`}
      >
        Original
      </button>
      <button
        type="button"
        aria-pressed={documentActive}
        onClick={() => onChange('document')}
        className={`relative z-10 inline-flex h-9 flex-1 cursor-pointer items-center justify-center rounded-full px-4 text-sm font-medium transition-colors duration-200 motion-reduce:transition-none md:min-w-[5.5rem] md:flex-none md:px-5 ${
          documentActive
            ? 'text-[var(--text-on-brand)]'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
        }`}
      >
        Document
      </button>
    </div>
  );
}
