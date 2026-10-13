'use client';

import { useEffect, useRef } from 'react';
import { TextLayer, type PDFDocumentProxy } from 'pdfjs-dist';
import { clampPreviewPage, pdfIsOpen } from '@/lib/document-preview';
import './pdf-text-layer.css';

type PdfCanvasProps = {
  pdf: PDFDocumentProxy;
  page: number;
  /** 1 = la page tient dans la largeur du cadre. */
  zoom?: number;
  onDrawn?: () => void;
  /** La feuille de la fiche, mesurée au retour de la vue lecture. */
  marker?: boolean;
  /** Remplit une boîte déjà au bon ratio, sans changer sa hauteur. */
  fill?: boolean;
  /** Pose le texte du PDF sur la page, pour le sélectionner et le copier. */
  selectable?: boolean;
};

export function PdfCanvas({
  pdf,
  page,
  zoom = 1,
  onDrawn,
  marker = false,
  fill = false,
  selectable = false,
}: PdfCanvasProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    let cancelled = false;
    let task: { cancel: () => void } | null = null;
    let textTask: { cancel: () => void } | null = null;

    const draw = () => {
      task?.cancel();
      textTask?.cancel();
      textRef.current?.replaceChildren();
      const width = wrap.clientWidth;
      if (width < 10 || !pdfIsOpen(pdf)) return;
      const shown = clampPreviewPage(page, pdf.numPages);
      let pagePromise: ReturnType<PDFDocumentProxy['getPage']>;
      try {
        pagePromise = pdf.getPage(shown);
      } catch {
        return;
      }
      void pagePromise
        .then((pdfPage) => {
          if (cancelled || !pdfIsOpen(pdf)) return;
          const base = pdfPage.getViewport({ scale: 1 });
          const cssWidth = width * zoom;
          const pixelRatio = window.devicePixelRatio || 1;
          const viewport = pdfPage.getViewport({
            scale: (cssWidth / base.width) * pixelRatio,
          });
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          const renderTask = pdfPage.render({ canvas, viewport });
          task = renderTask;
          const layer = textRef.current;
          if (selectable && layer) {
            try {
              const cssViewport = pdfPage.getViewport({
                scale: cssWidth / base.width,
              });
              layer.style.setProperty(
                '--scale-factor',
                String(cssViewport.scale),
              );
              layer.style.setProperty(
                '--total-scale-factor',
                'calc(var(--scale-factor))',
              );
              layer.style.setProperty('--scale-round-x', '1px');
              layer.style.setProperty('--scale-round-y', '1px');
              const textLayer = new TextLayer({
                textContentSource: pdfPage.streamTextContent({
                  includeMarkedContent: true,
                }),
                container: layer,
                viewport: cssViewport,
              });
              textTask = textLayer;
              void textLayer.render().catch(() => undefined);
            } catch {
              // Un PDF sans texte reste lisible : on ne peut juste pas le copier.
            }
          }
          return renderTask.promise.then(() => {
            if (cancelled) return;
            canvas.classList.remove('h-0', 'w-0');
            canvas.classList.add(
              ...(fill
                ? ['absolute', 'inset-0', 'h-full', 'w-full']
                : ['h-auto', 'w-full']),
            );
            onDrawn?.();
          });
        })
        .catch(() => undefined);
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(wrap);
    return () => {
      cancelled = true;
      task?.cancel();
      textTask?.cancel();
      observer.disconnect();
    };
  }, [fill, onDrawn, page, pdf, selectable, zoom]);

  return (
    <>
      <div ref={wrapRef} className="h-0 w-full" aria-hidden />
      <canvas
        ref={canvasRef}
        data-sheet-page={marker ? '' : undefined}
        className="block h-0 w-0"
      />
      {selectable ? <div ref={textRef} className="pdf-text-layer" /> : null}
    </>
  );
}
