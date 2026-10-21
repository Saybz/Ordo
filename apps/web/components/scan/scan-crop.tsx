'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { clampCrop, type CropRect, fullCrop } from '@/lib/scan/image';

type ScanCropProps = {
  image: HTMLImageElement;
  onConfirm: (crop: CropRect) => void;
  onCancel: () => void;
};

type DragMode =
  | { kind: 'move'; startX: number; startY: number; origin: CropRect }
  | {
      kind: 'corner';
      corner: 'nw' | 'ne' | 'sw' | 'se';
      startX: number;
      startY: number;
      origin: CropRect;
    }
  | null;

function previewDataUrl(image: HTMLImageElement): string {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(image, 0, 0);
  return canvas.toDataURL('image/jpeg', 0.92);
}

/**
 * Recadrage manuel rectangle (fractions 0–1).
 * Pas de détection de bords : l’utilisateur ajuste les coins.
 */
export function ScanCrop({ image, onConfirm, onCancel }: ScanCropProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [crop, setCrop] = useState<CropRect>(fullCrop);
  const [drag, setDrag] = useState<DragMode>(null);
  const objectUrl = useMemo(() => previewDataUrl(image), [image]);

  const clientToFrac = useCallback((clientX: number, clientY: number) => {
    const frame = frameRef.current;
    if (!frame) return { fx: 0, fy: 0 };
    const rect = frame.getBoundingClientRect();
    return {
      fx: (clientX - rect.left) / rect.width,
      fy: (clientY - rect.top) / rect.height,
    };
  }, []);

  useEffect(() => {
    if (!drag) return;

    function onMove(event: PointerEvent) {
      const { fx, fy } = clientToFrac(event.clientX, event.clientY);
      setCrop((current) => {
        if (!drag) return current;
        if (drag.kind === 'move') {
          const dx = fx - drag.startX;
          const dy = fy - drag.startY;
          return clampCrop({
            x: drag.origin.x + dx,
            y: drag.origin.y + dy,
            w: drag.origin.w,
            h: drag.origin.h,
          });
        }
        const o = drag.origin;
        let x1 = o.x;
        let y1 = o.y;
        let x2 = o.x + o.w;
        let y2 = o.y + o.h;
        if (drag.corner === 'nw') {
          x1 = fx;
          y1 = fy;
        } else if (drag.corner === 'ne') {
          x2 = fx;
          y1 = fy;
        } else if (drag.corner === 'sw') {
          x1 = fx;
          y2 = fy;
        } else {
          x2 = fx;
          y2 = fy;
        }
        const x = Math.min(x1, x2);
        const y = Math.min(y1, y2);
        return clampCrop({
          x,
          y,
          w: Math.abs(x2 - x1),
          h: Math.abs(y2 - y1),
        });
      });
    }

    function onUp() {
      setDrag(null);
    }

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [drag, clientToFrac]);

  const aspect = image.naturalWidth / image.naturalHeight;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-[var(--text-secondary)]">
        Ajustez le cadre, puis validez. Vous pourrez ajouter d’autres pages
        ensuite.
      </p>
      <div
        ref={frameRef}
        className="relative mx-auto w-full max-w-lg touch-none overflow-hidden rounded-2xl bg-[var(--background-subtle)]"
        style={{ aspectRatio: `${aspect}` }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={objectUrl}
          alt="Page à recadrer"
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full object-contain"
        />
        <div
          className="absolute cursor-move border-2 border-[var(--action-primary)] bg-[var(--action-primary)]/10"
          style={{
            left: `${crop.x * 100}%`,
            top: `${crop.y * 100}%`,
            width: `${crop.w * 100}%`,
            height: `${crop.h * 100}%`,
          }}
          onPointerDown={(e) => {
            e.preventDefault();
            const { fx, fy } = clientToFrac(e.clientX, e.clientY);
            setDrag({
              kind: 'move',
              startX: fx,
              startY: fy,
              origin: crop,
            });
          }}
        >
          {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => (
            <button
              key={corner}
              type="button"
              aria-label={`Coin ${corner}`}
              className="absolute h-4 w-4 rounded-full border-2 border-[var(--action-primary)] bg-[var(--background-elevated)]"
              style={{
                left: corner.includes('w') ? '-0.5rem' : 'auto',
                right: corner.includes('e') ? '-0.5rem' : 'auto',
                top: corner.includes('n') ? '-0.5rem' : 'auto',
                bottom: corner.includes('s') ? '-0.5rem' : 'auto',
              }}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                const { fx, fy } = clientToFrac(e.clientX, e.clientY);
                setDrag({
                  kind: 'corner',
                  corner,
                  startX: fx,
                  startY: fy,
                  origin: crop,
                });
              }}
            />
          ))}
        </div>
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex h-10 min-w-0 flex-1 items-center justify-center whitespace-nowrap rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]"
        >
          Annuler
        </button>
        <button
          type="button"
          onClick={() => setCrop(fullCrop())}
          className="inline-flex h-10 min-w-0 flex-1 items-center justify-center whitespace-nowrap rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]"
        >
          Tout garder
        </button>
        <button
          type="button"
          onClick={() => onConfirm(clampCrop(crop))}
          className="inline-flex h-10 min-w-0 flex-1 items-center justify-center whitespace-nowrap rounded-xl bg-[var(--action-primary)] px-3 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)]"
        >
          Valider
        </button>
      </div>
    </div>
  );
}
