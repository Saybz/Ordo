'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { leadingPage, pagesToDraw, pdfIsOpen } from '@/lib/document-preview';
import { PdfCanvas } from '@/components/documents/pdf-canvas';

const A4 = 210 / 297;

type PageStackProps = {
  pdf: PDFDocumentProxy;
  pageCount: number;
  focusPage: number;
  /** Change pour amener focusPage en haut du défilement. */
  jump: number;
  onVisiblePage: (page: number) => void;
  onOpen?: (page: number, sheet: HTMLElement) => void;
  onStep?: (delta: -1 | 1) => void;
  /** Ancre la feuille sur la fiche, pour le retour de la vue lecture. */
  anchor?: boolean;
  poster?: { page: number; canvas: HTMLCanvasElement } | null;
  rootMargin?: string;
  scrollClass?: string;
  /** Le texte de la page peut être sélectionné. */
  selectable?: boolean;
};

export function PageStack({
  pdf,
  pageCount,
  focusPage,
  jump,
  onVisiblePage,
  onOpen,
  onStep,
  anchor = false,
  poster = null,
  rootMargin = '0px',
  scrollClass = 'scroll-mt-24',
  selectable = false,
}: PageStackProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef(focusPage);
  const onVisibleRef = useRef(onVisiblePage);
  const onOpenRef = useRef(onOpen);
  const onStepRef = useRef(onStep);
  const primed = useRef(false);
  const [aspects, setAspects] = useState<number[]>([]);
  const [drawn, setDrawn] = useState<number[]>(() =>
    pagesToDraw(focusPage, pageCount),
  );
  const [posterPage, setPosterPage] = useState<number | null>(
    poster?.page ?? null,
  );
  const clearPoster = useCallback(() => setPosterPage(null), []);
  const [seenJump, setSeenJump] = useState(jump);

  if (seenJump !== jump) {
    setSeenJump(jump);
    setDrawn(pagesToDraw(focusPage, pageCount));
  }

  useEffect(() => {
    let cancelled = false;
    void Promise.all(
      Array.from({ length: pageCount }, (_, index) => {
        if (!pdfIsOpen(pdf)) return Promise.resolve(A4);
        try {
          return pdf.getPage(index + 1).then(
            (pdfPage) => {
              const box = pdfPage.getViewport({ scale: 1 });
              return box.height > 0 ? box.width / box.height : A4;
            },
            () => A4,
          );
        } catch {
          return Promise.resolve(A4);
        }
      }),
    ).then((next) => {
      if (!cancelled) setAspects(next);
    });
    return () => {
      cancelled = true;
    };
  }, [pageCount, pdf]);

  useLayoutEffect(() => {
    pageRef.current = focusPage;
  }, [focusPage]);

  useEffect(() => {
    onVisibleRef.current = onVisiblePage;
    onOpenRef.current = onOpen;
    onStepRef.current = onStep;
  }, [onOpen, onStep, onVisiblePage]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const scroller = scrollParent(root);
    const heights = new Map<number, number>();
    let frame = 0;
    let pending = pageRef.current;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const page = Number((entry.target as HTMLElement).dataset.stackPage);
          if (!page) continue;
          heights.set(
            page,
            entry.isIntersecting ? entry.intersectionRect.height : 0,
          );
        }
        if (!primed.current) return;
        const lead = leadingPage(heights, pageRef.current);
        const keep = new Set(pagesToDraw(lead, pageCount));
        for (const [page, height] of heights) {
          if (height > 0) keep.add(page);
        }
        const next = [...keep].sort((a, b) => a - b);
        setDrawn((current) => (samePages(current, next) ? current : next));
        pending = lead;
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          if (pending !== pageRef.current) onVisibleRef.current(pending);
        });
      },
      {
        root: scroller,
        rootMargin,
        threshold: [0, 0.25, 0.5, 0.75, 1],
      },
    );

    for (const section of root.querySelectorAll<HTMLElement>(
      '[data-stack-page]',
    )) {
      observer.observe(section);
    }
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [pageCount, rootMargin]);

  useLayoutEffect(() => {
    const page = pageRef.current;
    if (jump === 0 && page <= 1) {
      primed.current = true;
      return;
    }
    const target = rootRef.current?.querySelector<HTMLElement>(
      `[data-stack-page="${page}"]`,
    );
    if (!target) return;
    scrollWithinParent(target, 'auto');
    primed.current = true;
  }, [jump, pageCount]);

  useLayoutEffect(() => {
    if (aspects.length === 0) return;
    const page = pageRef.current;
    if (page <= 1) return;
    const target = rootRef.current?.querySelector<HTMLElement>(
      `[data-stack-page="${page}"]`,
    );
    if (!target) return;
    scrollWithinParent(target, 'auto');
    primed.current = true;
  }, [aspects.length, pageRef]);

  function onKey(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (!onOpen && !onStep) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const sheet = rootRef.current?.querySelector<HTMLElement>(
        `[data-stack-page="${pageRef.current}"]`,
      );
      if (sheet) onOpenRef.current?.(pageRef.current, sheet);
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      onStepRef.current?.(-1);
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      onStepRef.current?.(1);
    }
  }

  const interactive = Boolean(onOpen || onStep);

  return (
    <div
      ref={rootRef}
      data-page-stack={anchor ? '' : undefined}
      tabIndex={interactive ? 0 : undefined}
      role={interactive ? 'group' : undefined}
      aria-label={pageCount > 1 ? `Document, ${pageCount} pages` : 'Document'}
      onKeyDown={interactive ? onKey : undefined}
      className="flex flex-col gap-4 outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--text-brand)] md:gap-6"
    >
      {Array.from({ length: pageCount }, (_, index) => {
        const page = index + 1;
        const showPoster = poster?.page === page && posterPage === page;
        return (
          <section
            key={page}
            data-stack-page={page}
            data-fiche-page={anchor ? page : undefined}
            className={scrollClass}
          >
            {pageCount > 1 ? (
              <p className="mb-2 text-xs text-[var(--text-tertiary)]">
                Page {page}
              </p>
            ) : null}
            <div
              onClick={
                onOpen
                  ? (event) => {
                      const sheet = event.currentTarget.closest('section');
                      if (sheet instanceof HTMLElement) onOpen(page, sheet);
                    }
                  : undefined
              }
              className={`relative bg-white shadow-[0_1px_2px_rgba(26,25,23,0.06),0_0_0_1px_rgba(26,25,23,0.08)] ${
                onOpen ? 'cursor-zoom-in' : ''
              }`}
              style={{ aspectRatio: aspects[index] ?? A4 }}
            >
              {showPoster && poster ? (
                <PagePoster source={poster.canvas} />
              ) : null}
              {drawn.includes(page) ? (
                <PdfCanvas
                  pdf={pdf}
                  page={page}
                  marker={anchor}
                  fill
                  selectable={selectable}
                  onDrawn={poster?.page === page ? clearPoster : undefined}
                />
              ) : null}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function PagePoster({ source }: { source: HTMLCanvasElement }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    canvas.width = source.width;
    canvas.height = source.height;
    canvas.getContext('2d')?.drawImage(source, 0, 0);
  }, [source]);
  return (
    <canvas ref={ref} aria-hidden className="absolute inset-0 h-full w-full" />
  );
}

function scrollWithinParent(target: HTMLElement, behavior: ScrollBehavior) {
  const scroller = scrollParent(target);
  if (!scroller) {
    target.scrollIntoView({ block: 'start', behavior });
    return;
  }
  const margin =
    Number.parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  const top =
    scroller.scrollTop +
    (target.getBoundingClientRect().top -
      scroller.getBoundingClientRect().top) -
    margin;
  scroller.scrollTo({ top, behavior });
}

function scrollParent(node: HTMLElement): HTMLElement | null {
  let current = node.parentElement;
  while (current) {
    const overflow = getComputedStyle(current).overflowY;
    if (overflow === 'auto' || overflow === 'scroll') return current;
    current = current.parentElement;
  }
  return null;
}

function samePages(left: number[], right: number[]): boolean {
  return (
    left.length === right.length &&
    left.every((page, index) => page === right[index])
  );
}
