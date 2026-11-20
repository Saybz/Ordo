'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import type {
  DocumentSummary,
  FolderSummary,
  SignaturePlacement,
  SignatureSummary,
} from '@ordo/shared-types';
import { DocumentLocationDialog } from '@/components/documents/document-row-actions';
import { PdfToolDocumentPicker } from '@/components/outils/pdf-tool-document-picker';
import { defaultPlacement } from '@/components/outils/sign-placement-canvas';
import { SignPlacementOverlay } from '@/components/outils/sign-placement-overlay';
import { SignatureManager } from '@/components/outils/signature-manager';
import { OrdoLoader } from '@/components/ui/ordo-loader';
import { useToast } from '@/components/ui/toast-provider';
import { ApiError } from '@/lib/api/client';
import { fetchDocumentBytes, getDocument } from '@/lib/api/documents';
import { listFolders } from '@/lib/api/folders';
import { signerDocument } from '@/lib/api/outils';
import { downloadSignature } from '@/lib/api/signatures';
import { pageMeasure } from '@/lib/page-measure';
import { useWhen } from '@/lib/use-when';

const btnPrimary =
  'inline-flex h-10 cursor-pointer items-center justify-center rounded-xl bg-[var(--action-primary)] px-4 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60';

const btnSecondary =
  'inline-flex h-10 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] disabled:opacity-60';

function errMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return fallback;
}

function SignerInner() {
  const router = useRouter();
  const search = useSearchParams();
  const toast = useToast();
  const presetDocId = search.get('documentId');

  const [signatures, setSignatures] = useState<SignatureSummary[]>([]);
  const [signatureId, setSignatureId] = useState<string | null>(null);
  const [signatureUrl, setSignatureUrl] = useState<string | null>(null);
  const [doc, setDoc] = useState<DocumentSummary | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(1);
  const [placements, setPlacements] = useState<SignaturePlacement[]>([]);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [pending, setPending] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [createdDoc, setCreatedDoc] = useState<DocumentSummary | null>(null);
  const [folders, setFolders] = useState<FolderSummary[]>([]);

  const onListChange = useCallback((list: SignatureSummary[]) => {
    setSignatures(list);
  }, []);

  const onSelectSignature = useCallback((id: string | null) => {
    setSignatureId(id);
    setPlacements([]);
    setActiveIndex(null);
  }, []);

  const loadPresetDoc = useCallback(() => {
    if (!presetDocId) return;
    if (doc?.id === presetDocId) return;
    void getDocument(presetDocId)
      .then((detail) => {
        if (detail.mimeType !== 'application/pdf') {
          toast({ message: 'Seuls les PDF peuvent être signés.' });
          return;
        }
        setDoc(detail);
      })
      .catch(() => toast({ message: 'Document introuvable.' }));
  }, [doc?.id, presetDocId, toast]);

  useWhen(Boolean(presetDocId) && doc?.id !== presetDocId, loadPresetDoc);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      if (!signatureId) {
        setSignatureUrl(null);
        return;
      }
      void downloadSignature(signatureId)
        .then(({ url }) => {
          if (!cancelled) setSignatureUrl(url);
        })
        .catch(() => {
          if (!cancelled) setSignatureUrl(null);
        });
    });
    return () => {
      cancelled = true;
    };
  }, [signatureId]);

  useEffect(() => {
    let cancelled = false;
    let task: { destroy: () => Promise<void> } | null = null;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      if (!doc) {
        setPdf(null);
        return;
      }
      void (async () => {
        try {
          const bytes = await fetchDocumentBytes(doc.id);
          const pdfjs = await import('pdfjs-dist');
          pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
          const loading = pdfjs.getDocument({ data: bytes.slice() });
          task = loading;
          const proxy = await loading.promise;
          if (cancelled) {
            void loading.destroy();
            return;
          }
          setPdf(proxy);
          setPageCount(proxy.numPages);
          setPage(1);
          setPlacements([]);
          setActiveIndex(null);
        } catch {
          if (!cancelled) toast({ message: 'Aperçu PDF indisponible.' });
        }
      })();
    });
    return () => {
      cancelled = true;
      void Promise.resolve().then(() => {
        setPdf(null);
      });
      const pendingTask = task;
      if (pendingTask) window.setTimeout(() => void pendingTask.destroy(), 0);
    };
  }, [doc, toast]);

  const selectedSig = useMemo(
    () => signatures.find((s) => s.id === signatureId) ?? null,
    [signatureId, signatures],
  );

  const aspect = selectedSig
    ? selectedSig.width / Math.max(selectedSig.height, 1)
    : 3;

  /** Première pose : différée (pas de setState sync dans l’effet). */
  useEffect(() => {
    if (!placing || placements.length > 0) return;
    const first = defaultPlacement(page, aspect);
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      setPlacements([first]);
      setActiveIndex(0);
    });
    return () => {
      cancelled = true;
    };
  }, [placing, placements.length, page, aspect]);

  const openPlacement = useCallback(() => {
    if (!signatureId) {
      toast({ message: 'Choisissez ou créez une Signature d’abord.' });
      return;
    }
    if (!doc) {
      toast({ message: 'Choisissez un PDF.' });
      return;
    }
    setPlacing(true);
  }, [doc, signatureId, toast]);

  const onConfirm = async () => {
    if (!doc || !signatureId || placements.length === 0) {
      toast({
        message: 'Choisissez un PDF, une Signature et au moins un emplacement.',
      });
      return;
    }
    setPending(true);
    try {
      const result = await signerDocument({
        documentId: doc.id,
        signatureId,
        placements,
      });
      const [tree] = await Promise.all([listFolders()]);
      setFolders(tree);
      setCreatedDoc(result.document);
      setPlacing(false);
    } catch (error) {
      toast({ message: errMessage(error, 'Signature impossible.') });
    } finally {
      setPending(false);
    }
  };

  const goToCreated = (target: DocumentSummary) => {
    router.push(`/documents/${target.id}`);
  };

  return (
    <div className={`${pageMeasure.list} flex flex-col gap-6 py-6`}>
      <header className="flex flex-col gap-1">
        <p className="text-sm text-[var(--text-tertiary)]">
          {presetDocId ? (
            <>
              <Link
                href={`/documents/${presetDocId}`}
                className="hover:text-[var(--text-secondary)] hover:underline"
              >
                {doc?.id === presetDocId ? doc.title : 'Document'}
              </Link>
              {' · '}
            </>
          ) : null}
          <Link
            href="/outils"
            className="hover:text-[var(--text-secondary)] hover:underline"
          >
            Outils
          </Link>
          {' · '}
          Signer
        </p>
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
          Signer un PDF
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Créez ou choisissez une Signature, puis posez-la sur un PDF. Le
          résultat est un nouveau Document ; l’original reste intact.
        </p>
        {presetDocId ? (
          <div className="pt-1">
            <Link
              href={`/documents/${presetDocId}`}
              className="inline-flex h-9 items-center text-sm font-medium text-[var(--text-brand)] hover:underline"
            >
              ← Retour au document
            </Link>
          </div>
        ) : null}
      </header>

      <section className="flex flex-col gap-4 rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] p-5">
        <h2 className="text-sm font-medium text-[var(--text-primary)]">
          1. Signature
        </h2>
        <SignatureManager
          selectedId={signatureId}
          onSelect={onSelectSignature}
          onListChange={onListChange}
        />
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] p-5">
        <h2 className="text-sm font-medium text-[var(--text-primary)]">
          2. Document PDF
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className={btnSecondary}
            onClick={() => setPickerOpen(true)}
          >
            {doc ? 'Changer de document' : 'Choisir un PDF…'}
          </button>
          {doc ? (
            <span className="truncate text-sm text-[var(--text-primary)]">
              {doc.title}
            </span>
          ) : null}
        </div>
        {doc ? (
          <div className="flex flex-wrap items-center gap-3 border-t border-[var(--border-default)] pt-3">
            <button
              type="button"
              className={btnPrimary}
              disabled={!signatureId}
              onClick={openPlacement}
            >
              {placements.length > 0
                ? 'Ajuster les emplacements'
                : 'Placer la Signature…'}
            </button>
            {placements.length > 0 ? (
              <span className="text-sm text-[var(--text-secondary)]">
                {placements.length} pose
                {placements.length > 1 ? 's' : ''} · page
                {new Set(placements.map((p) => p.page)).size > 1
                  ? 's'
                  : ''}{' '}
                {[...new Set(placements.map((p) => p.page))]
                  .sort((a, b) => a - b)
                  .join(', ')}
              </span>
            ) : (
              <span className="text-sm text-[var(--text-tertiary)]">
                Plein écran — plusieurs poses, plusieurs pages.
              </span>
            )}
          </div>
        ) : null}
      </section>

      {placements.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={btnPrimary}
            disabled={pending || !doc || !signatureId}
            onClick={() => void onConfirm()}
          >
            {pending ? 'Création…' : 'Créer le document signé'}
          </button>
        </div>
      ) : null}

      <PdfToolDocumentPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        excludeId={doc?.id}
        onPick={(picked) => {
          setDoc(picked);
          setPlacements([]);
          setActiveIndex(null);
          setPickerOpen(false);
          if (signatureId) setPlacing(true);
          else
            toast({
              message: 'Choisissez une Signature, puis placez-la sur le PDF.',
            });
        }}
      />

      <SignPlacementOverlay
        open={placing}
        title={doc?.title ?? ''}
        pdf={pdf}
        page={page}
        pageCount={pageCount}
        onPage={setPage}
        signatureUrl={signatureUrl}
        aspect={aspect}
        placements={placements}
        activeIndex={activeIndex}
        onPlacementsChange={setPlacements}
        onActiveIndexChange={setActiveIndex}
        pending={pending}
        onClose={() => setPlacing(false)}
        onConfirm={() => void onConfirm()}
      />

      {createdDoc ? (
        <DocumentLocationDialog
          mode="move"
          doc={createdDoc}
          folders={folders}
          markCurrent
          allowSamePlace
          title="Ranger le document signé"
          submitLabel="Ranger ici"
          pendingLabel="Rangement…"
          cancelLabel="Plus tard"
          hint="Ouvert sur l’emplacement du PDF d’origine. Changez de dossier si besoin, ou confirmez."
          onClose={() => {
            const target = createdDoc;
            setCreatedDoc(null);
            goToCreated(target);
          }}
          onDone={async () => {
            const target = createdDoc;
            setCreatedDoc(null);
            goToCreated(target);
          }}
        />
      ) : null}
    </div>
  );
}

function SignerFromQuery() {
  const search = useSearchParams();
  // Remonte si le documentId d’URL change (sinon l’état React garde l’ancien PDF).
  return <SignerInner key={search.get('documentId') ?? 'pick'} />;
}

export default function SignerPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-16">
          <OrdoLoader />
        </div>
      }
    >
      <SignerFromQuery />
    </Suspense>
  );
}
