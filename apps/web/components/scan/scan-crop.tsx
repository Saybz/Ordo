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
import {
  clampCrop,
  DOCUMENT_PREVIEW_FILTER,
  fitContainSize,
  fullCrop,
  type CropRect,
  type ScanEnhance,
} from '@/lib/scan/image';
import { useIsClient } from '@/lib/use-is-client';

type ScanCropProps = {
  image: HTMLImageElement;
  onConfirm: (crop: CropRect, enhance: ScanEnhance) => void;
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
  const [crop, setCrop] = useState<CropRect>(fullCrop);
  const [enhance, setEnhance] = useState<ScanEnhance>('document');
  const [dragging, setDragging] = useState(false);
  const [frameSize, setFrameSize] = useState({ width: 0, height: 0 });
  const previewSrc = image.currentSrc || image.src;

  const aspect =
    image.naturalWidth > 0 && image.naturalHeight > 0
      ? image.naturalWidth / image.naturalHeight
      : 1;

  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    function measure() {
      const el = hostRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setFrameSize(fitContainSize(rect.width, rect.height, aspect));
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
      setCrop(resizeFromOrigin(mode.origin, fx, fy, mode));
    }

    function onUp() {
      dragRef.current = null;
      setDragging(false);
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
  }

  const showFrame =
    frameSize.width > 1 && frameSize.height > 1 && Boolean(previewSrc);

  if (!mounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-[70] flex h-dvh w-screen flex-col bg-[var(--background-default)] select-none touch-none overscroll-none"
      style={{ WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}
    >
      <header className="flex shrink-0 items-center gap-2 border-b border-[var(--border-default)] px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <h2
          id={titleId}
          className="min-w-0 flex-1 text-sm font-semibold text-[var(--text-primary)]"
        >
          Recadrer
        </h2>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex h-10 cursor-pointer items-center rounded-xl px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]"
        >
          Annuler
        </button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-3 px-4 py-3">
        <p className="shrink-0 text-xs text-[var(--text-tertiary)]">
          Glissez les coins ou les bords. La page ne défile plus pendant
          l’ajustement.
        </p>

        <div
          ref={hostRef}
          className="flex min-h-0 flex-1 items-center justify-center"
          aria-busy={dragging || undefined}
        >
          {showFrame ? (
            <div
              ref={frameRef}
              className="relative touch-none overflow-hidden rounded-2xl bg-black/80 select-none"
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
                    enhance === 'document'
                      ? DOCUMENT_PREVIEW_FILTER
                      : undefined,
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
            <p className="text-sm text-[var(--text-tertiary)]">
              Préparation de l’aperçu…
            </p>
          )}
        </div>

        <div role="group" aria-label="Rendu" className="flex shrink-0 gap-2">
          <EnhanceChip
            active={enhance === 'none'}
            onClick={() => setEnhance('none')}
            label="Original"
          />
          <EnhanceChip
            active={enhance === 'document'}
            onClick={() => setEnhance('document')}
            label="Document"
          />
        </div>
      </div>

      <footer className="flex shrink-0 gap-2 border-t border-[var(--border-default)] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={() => setCrop(fullCrop())}
          className="inline-flex h-11 min-w-0 flex-1 cursor-pointer items-center justify-center whitespace-nowrap rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]"
        >
          Tout garder
        </button>
        <button
          type="button"
          disabled={!showFrame}
          onClick={() => onConfirm(clampCrop(crop), enhance)}
          className="inline-flex h-11 min-w-0 flex-[1.4] cursor-pointer items-center justify-center whitespace-nowrap rounded-xl bg-[var(--action-primary)] px-3 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Valider
        </button>
      </footer>
    </div>,
    document.body,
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

function EnhanceChip({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex h-10 flex-1 cursor-pointer items-center justify-center rounded-full border px-3 text-sm font-medium transition-colors ${
        active
          ? 'border-[var(--action-primary)] bg-[var(--action-primary)] text-[var(--text-on-brand)]'
          : 'border-[var(--border-default)] bg-[var(--background-elevated)] text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]'
      }`}
    >
      {label}
    </button>
  );
}
