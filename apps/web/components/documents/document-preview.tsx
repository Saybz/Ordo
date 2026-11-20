'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { useRouter, useSearchParams } from 'next/navigation';
import { Info, TriangleAlert } from 'lucide-react';
import type { AlerteSummary } from '@ordo/shared-types';
import type { PDFDocumentLoadingTask, PDFDocumentProxy } from 'pdfjs-dist';
import { fetchDocumentBytes } from '@/lib/api/documents';
import {
  clampPreviewPage,
  documentPageHref,
  orderAlertesForPage,
  previewKind,
  requestedPreviewPage,
  type SheetBox,
} from '@/lib/document-preview';
import {
  DocumentReader,
  PageBar,
} from '@/components/documents/document-reader';
import { PageStack } from '@/components/documents/page-stack';
import { DocumentSheetSkeleton } from '@/components/ui/skeleton';
import { useIsClient } from '@/lib/use-is-client';

type DocumentPreviewProps = {
  documentId: string;
  mimeType: string;
  title: string;
  alertes: AlerteSummary[];
  /** Remonte la barre de pages au-dessus du dock de triage Non lus. */
  raisePageBar?: boolean;
};

type Phase = 'loading' | 'ready' | 'error';

export function DocumentPreview({
  documentId,
  mimeType,
  title,
  alertes,
  raisePageBar = false,
}: DocumentPreviewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const kind = previewKind(mimeType);
  const [phase, setPhase] = useState<Phase>('loading');
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(kind === 'image' ? 1 : 0);
  const [attempt, setAttempt] = useState(0);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [origin, setOrigin] = useState<SheetBox | null>(null);
  const [snapshot, setSnapshot] = useState<HTMLCanvasElement | null>(null);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [pdfSource, setPdfSource] = useState<Uint8Array | null>(null);
  const [seenId, setSeenId] = useState(documentId);
  const [jump, setJump] = useState(0);
  const [target, setTarget] = useState<number | null>(null);
  const [readingPage, setReadingPage] = useState(1);
  const sheetRef = useRef<HTMLDivElement>(null);
  const publishedTask = useRef<PDFDocumentLoadingTask | null>(null);
  const readingRef = useRef(false);
  const shownRef = useRef(1);
  const targetRef = useRef<number | null>(null);
  const mounted = useIsClient();

  if (seenId !== documentId) {
    setSeenId(documentId);
    setPhase('loading');
    setBytes(null);
    setPdf(null);
    setPageCount(kind === 'image' ? 1 : 0);
    setReading(false);
    setDownloadError(null);
  }

  if (bytes !== pdfSource) {
    setPdfSource(bytes);
    setPdf(null);
  }

  useEffect(() => {
    let cancelled = false;
    void fetchDocumentBytes(documentId)
      .then((data) => {
        if (!cancelled) {
          setBytes(data);
          setPhase('ready');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDownloadError('Aperçu indisponible.');
          setPhase('error');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [attempt, documentId]);

  useEffect(() => {
    if (kind !== 'pdf' || !bytes) {
      const stale = publishedTask.current;
      publishedTask.current = null;
      if (stale) window.setTimeout(() => void stale.destroy(), 0);
      return;
    }
    let cancelled = false;
    let task: PDFDocumentLoadingTask | null = null;
    void import('pdfjs-dist')
      .then((pdfjs) => {
        if (cancelled) return;
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
        // Copie : pdf.js détache le buffer. Une seconde ouverture doit relire les octets.
        const data = bytes.slice();
        task = pdfjs.getDocument({ data });
        return task.promise.then((loaded) => {
          if (cancelled) {
            void task?.destroy();
            return;
          }
          const previous = publishedTask.current;
          publishedTask.current = task;
          setPdf(loaded);
          setPageCount(loaded.numPages);
          if (previous && previous !== task) {
            window.setTimeout(() => {
              void previous.destroy();
            }, 0);
          }
        });
      })
      .catch(() => {
        if (!cancelled) setPhase('error');
      });
    return () => {
      cancelled = true;
      if (task && task !== publishedTask.current) void task.destroy();
    };
  }, [bytes, kind]);

  useEffect(() => {
    return () => {
      const task = publishedTask.current;
      publishedTask.current = null;
      void task?.destroy();
    };
  }, []);

  const requested = requestedPreviewPage(searchParams.get('page'));
  const shown =
    pageCount > 0 ? clampPreviewPage(requested, pageCount) : requested;
  const focusPage = target ?? shown;
  const imageSrc = useMemo(
    () =>
      kind === 'image' && bytes ? URL.createObjectURL(bytesBlob(bytes)) : null,
    [bytes, kind],
  );

  useEffect(() => {
    if (!imageSrc) return;
    return () => URL.revokeObjectURL(imageSrc);
  }, [imageSrc]);

  useEffect(() => {
    readingRef.current = reading;
    shownRef.current = shown;
    targetRef.current = target;
  }, [reading, shown, target]);

  function goTo(page: number, fromScroll = false) {
    const next = pageCount > 0 ? clampPreviewPage(page, pageCount) : page;
    if (next === (targetRef.current ?? shownRef.current)) return;
    if (!fromScroll && !readingRef.current) {
      targetRef.current = next;
      setTarget(next);
      setJump((value) => value + 1);
      window.setTimeout(() => {
        setTarget((current) => (current === next ? null : current));
      }, 450);
    }
    router.replace(documentPageHref(documentId, next), { scroll: false });
  }

  function openReading(page: number, sheet: HTMLElement) {
    if (kind === 'pdf' && !pdf) return;
    const media = sheet.querySelector('canvas, img');
    const rect = (media ?? sheet).getBoundingClientRect();
    if (rect.width < 10) return;
    let copy: HTMLCanvasElement | null = null;
    if (media instanceof HTMLCanvasElement && media.width > 0) {
      copy = document.createElement('canvas');
      copy.width = media.width;
      copy.height = media.height;
      copy.getContext('2d')?.drawImage(media, 0, 0);
    }
    setOrigin({
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    });
    setSnapshot(copy);
    readingRef.current = true;
    setReadingPage(page);
    if (page !== shown) {
      router.replace(documentPageHref(documentId, page), { scroll: false });
    }
    setReading(true);
  }

  function onSheetKey(event: KeyboardEvent) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const sheet = sheetRef.current;
      if (sheet) openReading(shown, sheet);
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goTo(shown - 1);
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goTo(shown + 1);
    }
  }

  const ordered = orderAlertesForPage(alertes, focusPage);

  return (
    <div className={pageCount > 1 ? 'pb-24' : undefined}>
      <p className="sr-only" aria-live="polite">
        {pageCount > 0
          ? `Page ${focusPage} sur ${pageCount}, ${title}`
          : 'Chargement de l’aperçu'}
      </p>
      {ordered.length > 0 ? <AlerteStrip alertes={ordered} /> : null}

      {phase === 'loading' ? <SheetSkeleton /> : null}
      {phase === 'error' ? (
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--background-subtle)] px-6 py-16 text-center">
          <p className="text-sm text-[var(--text-secondary)]">
            {downloadError ?? 'Aperçu indisponible.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setPhase('loading');
              setAttempt((value) => value + 1);
            }}
            className="mt-4 cursor-pointer text-sm font-medium text-[var(--text-brand)]"
          >
            Réessayer
          </button>
        </div>
      ) : null}

      {phase === 'ready' && kind === 'unsupported' ? (
        <p className="rounded-2xl bg-[var(--background-subtle)] px-4 py-8 text-center text-sm text-[var(--text-secondary)]">
          Ce format ne s’affiche pas ici.
        </p>
      ) : null}

      {phase === 'ready' && kind === 'image' && imageSrc ? (
        <div
          ref={sheetRef}
          role="button"
          tabIndex={0}
          onClick={() => {
            const sheet = sheetRef.current;
            if (sheet) openReading(shown, sheet);
          }}
          onKeyDown={onSheetKey}
          aria-label={`Lire ${title}`}
          className="block w-full cursor-zoom-in rounded-sm bg-white p-3 shadow-[0_1px_2px_rgba(26,25,23,0.06),0_0_0_1px_rgba(26,25,23,0.08)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--text-brand)] md:p-6"
        >
          {/* Image déjà en mémoire. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageSrc}
            alt=""
            data-sheet-page=""
            className="mx-auto block h-auto max-h-[70vh] w-full object-contain"
          />
        </div>
      ) : null}

      {phase === 'ready' && kind === 'pdf' && pdf ? (
        <PageStack
          pdf={pdf}
          pageCount={pageCount}
          focusPage={focusPage}
          jump={jump}
          anchor
          rootMargin="-72px 0px 0px 0px"
          onVisiblePage={(page) => {
            if (readingRef.current || targetRef.current !== null) return;
            goTo(page, true);
          }}
          onOpen={openReading}
          onStep={(delta) => goTo(focusPage + delta)}
        />
      ) : null}
      {phase === 'ready' && kind === 'pdf' && !pdf ? (
        <DocumentSheetSkeleton />
      ) : null}

      {pageCount > 1 && !reading && mounted
        ? createPortal(
            <div
              className={
                raisePageBar
                  ? 'pointer-events-none fixed inset-x-0 z-40 flex justify-center bottom-[calc(env(safe-area-inset-bottom)+10.5rem)] md:bottom-24'
                  : 'pointer-events-none fixed inset-x-0 bottom-24 z-40 flex justify-center md:bottom-6'
              }
            >
              <div className="pointer-events-auto">
                <PageBar
                  page={focusPage}
                  pageCount={pageCount}
                  onPage={goTo}
                  compact
                  className="w-fit rounded-full border border-[var(--border-default)] bg-[var(--background-elevated)] shadow-sm"
                />
              </div>
            </div>,
            document.body,
          )
        : null}

      {reading && phase === 'ready' && origin ? (
        <DocumentReader
          title={title}
          page={readingPage}
          pageCount={Math.max(pageCount, 1)}
          onPage={(next) => {
            setReadingPage(next);
            goTo(next, true);
          }}
          onClose={(page) => {
            targetRef.current = page;
            setTarget(page);
            setJump((value) => value + 1);
            if (page !== shownRef.current) {
              router.replace(documentPageHref(documentId, page), {
                scroll: false,
              });
            }
            window.setTimeout(() => {
              setTarget((current) => (current === page ? null : current));
            }, 450);
            setReading(false);
            (
              document.querySelector<HTMLElement>('[data-page-stack]') ??
              sheetRef.current
            )?.focus();
          }}
          pdf={kind === 'pdf' ? pdf : null}
          imageSrc={imageSrc}
          origin={origin}
          snapshot={snapshot}
        />
      ) : null}
    </div>
  );
}

function AlerteStrip({ alertes }: { alertes: AlerteSummary[] }) {
  return (
    <ul className="mb-4 flex flex-col gap-2">
      {alertes.map((alerte) => {
        const urgente = alerte.priority === 'urgente';
        return (
          <li
            key={alerte.id}
            className="flex items-start gap-2 text-sm text-[var(--text-primary)]"
          >
            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                urgente
                  ? 'bg-[var(--status-error-subtle)] text-[var(--status-error)]'
                  : 'bg-[var(--background-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              {urgente ? (
                <TriangleAlert className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <Info className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
              {urgente ? 'Urgente' : 'À noter'}
            </span>
            <span>{alerte.message}</span>
          </li>
        );
      })}
    </ul>
  );
}

function SheetSkeleton() {
  return <DocumentSheetSkeleton />;
}

function bytesBlob(bytes: Uint8Array): Blob {
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  return new Blob([copy]);
}
