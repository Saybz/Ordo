'use client';

import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { SignaturePlacement } from '@ordo/shared-types';
import { pdfIsOpen } from '@/lib/document-preview';

type SignPlacementCanvasProps = {
  pdf: PDFDocumentProxy;
  page: number;
  signatureUrl: string | null;
  aspect: number;
  placements: SignaturePlacement[];
  activeIndex: number | null;
  onSelect: (index: number) => void;
  onMove: (index: number, next: SignaturePlacement) => void;
  /** Utilise toute la largeur du conteneur (aperçu plein écran). */
  fillWidth?: boolean;
};

export const DEFAULT_SIGNATURE_WIDTH = 0.28;
const MIN_WIDTH = 0.08;
const MAX_WIDTH = 0.55;

type Corner = 'nw' | 'ne' | 'sw' | 'se';

type DragState =
  | {
      kind: 'move';
      index: number;
      ox: number;
      oy: number;
    }
  | {
      kind: 'resize';
      index: number;
      corner: Corner;
      start: SignaturePlacement;
      /** Poignée en coords page 0–1 au pointerdown. */
      startPx: number;
      startPy: number;
    };

export function defaultPlacement(
  page: number,
  aspect: number,
  offset = 0,
): SignaturePlacement {
  const height = Math.min(
    DEFAULT_SIGNATURE_WIDTH / Math.max(aspect, 0.2),
    0.25,
  );
  const shift = Math.min(offset * 0.04, 0.2);
  return {
    page,
    x: Math.min(0.55 + shift, 1 - DEFAULT_SIGNATURE_WIDTH),
    y: Math.max(0, 0.82 - height - shift),
    width: DEFAULT_SIGNATURE_WIDTH,
    height,
  };
}

function clampPlacement(
  next: SignaturePlacement,
  aspect: number,
): SignaturePlacement {
  const safeAspect = Math.max(aspect, 0.2);
  let width = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, next.width));
  let height = width / safeAspect;
  if (height > 0.45) {
    height = 0.45;
    width = height * safeAspect;
  }
  let x = next.x;
  let y = next.y;
  if (x + width > 1) x = 1 - width;
  if (y + height > 1) y = 1 - height;
  x = Math.max(0, x);
  y = Math.max(0, y);
  return { ...next, x, y, width, height };
}

function resizeFromCorner(
  start: SignaturePlacement,
  corner: Corner,
  px: number,
  py: number,
  aspect: number,
): SignaturePlacement {
  const safeAspect = Math.max(aspect, 0.2);
  const right = start.x + start.width;
  const bottom = start.y + start.height;

  let x = start.x;
  let y = start.y;
  let width: number;

  switch (corner) {
    case 'se':
      width = px - start.x;
      break;
    case 'sw':
      width = right - px;
      x = px;
      break;
    case 'ne':
      width = px - start.x;
      break;
    case 'nw':
      width = right - px;
      x = px;
      break;
  }

  width = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, width));
  const height = width / safeAspect;

  if (corner === 'ne' || corner === 'nw') {
    y = bottom - height;
  }
  if (corner === 'sw' || corner === 'nw') {
    x = right - width;
  }

  // Ancre opposée figée après clamp taille.
  if (corner === 'se') {
    x = start.x;
    y = start.y;
  } else if (corner === 'sw') {
    x = right - width;
    y = start.y;
  } else if (corner === 'ne') {
    x = start.x;
    y = bottom - height;
  } else {
    x = right - width;
    y = bottom - height;
  }

  return clampPlacement({ page: start.page, x, y, width, height }, safeAspect);
}

const CORNERS: { id: Corner; className: string; cursor: string }[] = [
  {
    id: 'nw',
    className: 'left-0 top-0 -translate-x-1/2 -translate-y-1/2',
    cursor: 'cursor-nwse-resize',
  },
  {
    id: 'ne',
    className: 'right-0 top-0 translate-x-1/2 -translate-y-1/2',
    cursor: 'cursor-nesw-resize',
  },
  {
    id: 'sw',
    className: 'bottom-0 left-0 -translate-x-1/2 translate-y-1/2',
    cursor: 'cursor-nesw-resize',
  },
  {
    id: 'se',
    className: 'bottom-0 right-0 translate-x-1/2 translate-y-1/2',
    cursor: 'cursor-nwse-resize',
  },
];

/**
 * Aperçu PDF + cadres Signature déplaçables / redimensionnables (coords 0–1).
 */
export function SignPlacementCanvas({
  pdf,
  page,
  signatureUrl,
  aspect,
  placements,
  activeIndex,
  onSelect,
  onMove,
  fillWidth = false,
}: SignPlacementCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const drag = useRef<DragState | null>(null);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) setReady(false);
    });
    void (async () => {
      if (!pdfIsOpen(pdf)) return;
      let pdfPage;
      try {
        pdfPage = await pdf.getPage(page);
      } catch {
        return;
      }
      if (cancelled || !pdfIsOpen(pdf)) return;
      const viewport = pdfPage.getViewport({ scale: 1 });
      const wrap = wrapRef.current;
      const canvas = canvasRef.current;
      if (!wrap || !canvas || cancelled) return;
      const available = wrap.clientWidth || 480;
      const maxW = fillWidth ? available : Math.min(available, 640);
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      const cssScale = maxW / viewport.width;
      const rendered = pdfPage.getViewport({ scale: cssScale * pixelRatio });
      canvas.width = Math.floor(rendered.width);
      canvas.height = Math.floor(rendered.height);
      canvas.style.width = '100%';
      canvas.style.height = 'auto';
      try {
        await pdfPage.render({ canvas, viewport: rendered }).promise;
      } catch {
        return;
      }
      if (!cancelled && pdfIsOpen(pdf)) setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [fillWidth, pdf, page]);

  const onPage = placements
    .map((p, index) => ({ p, index }))
    .filter(({ p }) => p.page === page);

  const canvasRect = () => canvasRef.current?.getBoundingClientRect() ?? null;

  const pointerOnPage = (event: { clientX: number; clientY: number }) => {
    const rect = canvasRect();
    if (!rect || rect.width === 0 || rect.height === 0) return null;
    return {
      rect,
      px: (event.clientX - rect.left) / rect.width,
      py: (event.clientY - rect.top) / rect.height,
    };
  };

  const onMovePointerDown = (
    event: React.PointerEvent<HTMLDivElement>,
    index: number,
    placement: SignaturePlacement,
  ) => {
    const pos = pointerOnPage(event);
    if (!pos) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    onSelect(index);
    const boxLeft = pos.rect.left + placement.x * pos.rect.width;
    const boxTop = pos.rect.top + placement.y * pos.rect.height;
    drag.current = {
      kind: 'move',
      index,
      ox: event.clientX - boxLeft,
      oy: event.clientY - boxTop,
    };
  };

  const onResizePointerDown = (
    event: React.PointerEvent<HTMLButtonElement>,
    index: number,
    placement: SignaturePlacement,
    corner: Corner,
  ) => {
    const pos = pointerOnPage(event);
    if (!pos) return;
    event.stopPropagation();
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    onSelect(index);
    drag.current = {
      kind: 'resize',
      index,
      corner,
      start: placement,
      startPx: pos.px,
      startPy: pos.py,
    };
  };

  const onPointerMove = (event: React.PointerEvent) => {
    if (!drag.current) return;
    const state = drag.current;
    const placement = placements[state.index];
    if (!placement) return;
    const pos = pointerOnPage(event);
    if (!pos) return;

    if (state.kind === 'move') {
      let x = (event.clientX - pos.rect.left - state.ox) / pos.rect.width;
      let y = (event.clientY - pos.rect.top - state.oy) / pos.rect.height;
      x = Math.min(Math.max(0, x), 1 - placement.width);
      y = Math.min(Math.max(0, y), 1 - placement.height);
      onMove(state.index, { ...placement, page, x, y });
      return;
    }

    onMove(
      state.index,
      resizeFromCorner(state.start, state.corner, pos.px, pos.py, aspect),
    );
  };

  const onPointerUp = () => {
    drag.current = null;
  };

  return (
    <div ref={wrapRef} className="relative w-full overflow-auto">
      <div className="relative inline-block w-full max-w-full">
        <canvas
          ref={canvasRef}
          className="block h-auto w-full max-w-full rounded-lg bg-white"
        />
        {signatureUrl && ready
          ? onPage.map(({ p, index }) => {
              const active = index === activeIndex;
              return (
                <div
                  key={index}
                  role="button"
                  tabIndex={0}
                  aria-label={`Signature ${index + 1}`}
                  aria-pressed={active}
                  className={`absolute touch-none border-2 bg-white/40 ${
                    active
                      ? 'z-10 cursor-grab border-[var(--text-brand)] active:cursor-grabbing'
                      : 'z-[1] cursor-pointer border-[var(--border-strong)] opacity-80'
                  }`}
                  style={{
                    left: `${p.x * 100}%`,
                    top: `${p.y * 100}%`,
                    width: `${p.width * 100}%`,
                    height: `${p.height * 100}%`,
                  }}
                  onPointerDown={(e) => onMovePointerDown(e, index, p)}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  onPointerCancel={onPointerUp}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={signatureUrl}
                    alt=""
                    className="pointer-events-none h-full w-full object-contain"
                    draggable={false}
                  />
                  {active
                    ? CORNERS.map((corner) => (
                        <button
                          key={corner.id}
                          type="button"
                          aria-label={`Redimensionner ${corner.id}`}
                          className={`absolute z-20 h-3.5 w-3.5 rounded-full border-2 border-[var(--text-brand)] bg-white shadow-sm sm:h-4 sm:w-4 ${corner.className} ${corner.cursor}`}
                          onPointerDown={(e) =>
                            onResizePointerDown(e, index, p, corner.id)
                          }
                          onPointerMove={onPointerMove}
                          onPointerUp={onPointerUp}
                          onPointerCancel={onPointerUp}
                        />
                      ))
                    : null}
                </div>
              );
            })
          : null}
      </div>
    </div>
  );
}
