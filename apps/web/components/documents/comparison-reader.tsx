'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import type { PDFDocumentLoadingTask, PDFDocumentProxy } from 'pdfjs-dist';
import { DocumentReader } from '@/components/documents/document-reader';
import { downloadDocument } from '@/lib/api/documents';
import { previewKind, type SheetBox } from '@/lib/document-preview';

type ComparisonReaderProps = {
  documentId: string;
  title: string;
  mimeType: string;
  page: number;
  onClose: () => void;
};

/**
 * La même lecture que sur la fiche, ouverte par-dessus la Comparaison.
 * Fermer revient à la liste, sans passer par la fiche.
 */
export function ComparisonReader({
  documentId,
  title,
  mimeType,
  page,
  onClose,
}: ComparisonReaderProps) {
  const kind = previewKind(mimeType);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>(() =>
    previewKind(mimeType) === 'unsupported' ? 'error' : 'loading',
  );
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [pageCount, setPageCount] = useState(1);
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [readingPage, setReadingPage] = useState(page);
  const [origin] = useState<SheetBox>(() => restingOrigin());

  useEffect(() => {
    if (kind === 'unsupported') return;
    let cancelled = false;
    let task: PDFDocumentLoadingTask | null = null;
    let blobUrl: string | null = null;

    void downloadDocument(documentId)
      .then(async (download) => {
        const response = await fetch(download.url);
        if (!response.ok) throw new Error('download');
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (cancelled) return;
        if (kind === 'image') {
          blobUrl = URL.createObjectURL(bytesBlob(bytes));
          setImageSrc(blobUrl);
          setPageCount(1);
          setPhase('ready');
          return;
        }
        const pdfjs = await import('pdfjs-dist');
        if (cancelled) return;
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
        task = pdfjs.getDocument({ data: bytes.slice() });
        const document = await task.promise;
        if (cancelled) {
          void task.destroy();
          return;
        }
        setPdf(document);
        setPageCount(document.numPages);
        setReadingPage((current) =>
          Math.min(Math.max(current, 1), document.numPages),
        );
        setPhase('ready');
      })
      .catch(() => {
        if (!cancelled) setPhase('error');
      });

    return () => {
      cancelled = true;
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      const pending = task;
      if (pending) window.setTimeout(() => void pending.destroy(), 0);
    };
  }, [documentId, kind]);

  if (phase === 'ready' && origin && (pdf || imageSrc)) {
    return (
      <DocumentReader
        title={title}
        page={readingPage}
        pageCount={pageCount}
        onPage={setReadingPage}
        onClose={() => onClose()}
        pdf={pdf}
        imageSrc={imageSrc}
        origin={origin}
        snapshot={null}
      />
    );
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Aperçu, ${title}`}
      className="fixed inset-0 z-50 flex flex-col bg-[var(--background-default)]"
    >
      <div className="flex items-center gap-2 border-b border-[var(--border-default)] px-3 py-2">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer l'aperçu"
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]"
        >
          <X className="h-5 w-5" strokeWidth={1.75} />
        </button>
        <p className="min-w-0 flex-1 truncate text-sm font-medium text-[var(--text-primary)]">
          {title}
        </p>
      </div>
      <div className="flex flex-1 items-center justify-center px-6">
        {phase === 'error' ? (
          <p className="text-sm text-[var(--status-error)]" role="alert">
            Aperçu indisponible.
          </p>
        ) : (
          <p className="text-sm text-[var(--text-tertiary)]">Chargement…</p>
        )}
      </div>
    </div>,
    document.body,
  );
}

function restingOrigin(): SheetBox {
  if (typeof window === 'undefined') {
    return { left: 80, top: 72, width: 480, height: 648 };
  }
  const width = Math.min(720, Math.max(280, window.innerWidth - 128));
  return {
    left: (window.innerWidth - width) / 2,
    top: 72,
    width,
    height: Math.round(width * 1.35),
  };
}

function bytesBlob(bytes: Uint8Array): Blob {
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  return new Blob([copy]);
}
