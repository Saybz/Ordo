'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useState } from 'react';
import type { CompressLevel, DocumentSummary } from '@ordo/shared-types';
import { PdfToolDocumentPicker } from '@/components/outils/pdf-tool-document-picker';
import { OrdoLoader } from '@/components/ui/ordo-loader';
import { useToast } from '@/components/ui/toast-provider';
import { ApiError } from '@/lib/api/client';
import { getDocument } from '@/lib/api/documents';
import { compresserDocument } from '@/lib/api/outils';
import { pageMeasure } from '@/lib/page-measure';
import { useWhen } from '@/lib/use-when';

const btnPrimary =
  'inline-flex h-10 cursor-pointer items-center justify-center rounded-xl bg-[var(--action-primary)] px-4 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60';

const btnSecondary =
  'inline-flex h-10 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] disabled:opacity-60';

const LEVELS: ReadonlyArray<{
  id: CompressLevel;
  title: string;
  hint: string;
}> = [
  {
    id: 'peu',
    title: 'Peu',
    hint: 'Qualité impression (~300 dpi).',
  },
  {
    id: 'moyen',
    title: 'Moyen',
    hint: 'Lecture écran (~150 dpi).',
  },
  {
    id: 'beaucoup',
    title: 'Beaucoup',
    hint: 'Envoi / web (~72 dpi).',
  },
];

function formatBytes(n: number): string {
  if (n < 1024) return `${n} o`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} Ko`;
  return `${(n / (1024 * 1024)).toFixed(1)} Mo`;
}

function errMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return fallback;
}

function CompresserInner() {
  const router = useRouter();
  const search = useSearchParams();
  const toast = useToast();
  const presetDocId = search.get('documentId');

  const [doc, setDoc] = useState<DocumentSummary | null>(null);
  const [level, setLevel] = useState<CompressLevel>('moyen');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [lastSizes, setLastSizes] = useState<{
    before: number;
    after: number;
  } | null>(null);

  const loadPresetDoc = useCallback(() => {
    if (!presetDocId) return;
    if (doc?.id === presetDocId) return;
    void getDocument(presetDocId)
      .then((detail) => {
        if (detail.mimeType !== 'application/pdf') {
          toast({ message: 'Seuls les PDF peuvent être compressés.' });
          return;
        }
        setDoc(detail);
      })
      .catch(() => toast({ message: 'Document introuvable.' }));
  }, [doc?.id, presetDocId, toast]);

  useWhen(
    Boolean(presetDocId) && doc?.id !== presetDocId,
    loadPresetDoc,
  );

  const onConfirm = async () => {
    if (!doc) {
      toast({ message: 'Choisissez un PDF.' });
      return;
    }
    setPending(true);
    setLastSizes(null);
    try {
      const result = await compresserDocument({
        documentId: doc.id,
        level,
      });
      setLastSizes({
        before: result.sizeBytesBefore,
        after: result.sizeBytesAfter,
      });
      toast({
        message: `Compressé : ${formatBytes(result.sizeBytesBefore)} → ${formatBytes(result.sizeBytesAfter)}`,
        action: {
          label: 'Ouvrir',
          onSelect: () => router.push(`/documents/${result.document.id}`),
        },
      });
      router.push(`/documents/${result.document.id}`);
    } catch (error) {
      toast({ message: errMessage(error, 'Compression impossible.') });
    } finally {
      setPending(false);
    }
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
          Compresser
        </p>
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
          Compresser un PDF
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Nouveau Document allégé. L’original n’est pas modifié.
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

      <section className="flex flex-col gap-3 rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] p-5">
        <h2 className="text-sm font-medium text-[var(--text-primary)]">
          Document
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
            <span className="text-sm text-[var(--text-primary)]">
              {doc.title}
              <span className="text-[var(--text-tertiary)]">
                {' '}
                · {formatBytes(doc.sizeBytes)}
              </span>
            </span>
          ) : null}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-[var(--text-primary)]">
          Niveau
        </h2>
        <ul className="grid gap-3 sm:grid-cols-3">
          {LEVELS.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => setLevel(item.id)}
                className={`flex h-full w-full flex-col gap-1 rounded-2xl border p-4 text-left ${
                  level === item.id
                    ? 'border-[var(--text-brand)] bg-[var(--background-subtle)]'
                    : 'border-[var(--border-default)] bg-[var(--background-elevated)] hover:bg-[var(--background-subtle)]'
                }`}
              >
                <span className="text-base font-medium text-[var(--text-primary)]">
                  {item.title}
                </span>
                <span className="text-sm text-[var(--text-secondary)]">
                  {item.hint}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {lastSizes ? (
        <p className="text-sm text-[var(--text-secondary)]">
          Dernier résultat : {formatBytes(lastSizes.before)} →{' '}
          {formatBytes(lastSizes.after)}
        </p>
      ) : null}

      <button
        type="button"
        className={btnPrimary}
        disabled={pending || !doc}
        onClick={() => void onConfirm()}
      >
        {pending ? 'Compression…' : 'Créer le document compressé'}
      </button>

      <PdfToolDocumentPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        excludeId={doc?.id}
        onPick={(picked) => {
          setDoc(picked);
          setPickerOpen(false);
        }}
      />
    </div>
  );
}

function CompresserFromQuery() {
  const search = useSearchParams();
  // Remonte si le documentId d’URL change (sinon l’état React garde l’ancien PDF).
  return <CompresserInner key={search.get('documentId') ?? 'pick'} />;
}

export default function CompresserPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-16">
          <OrdoLoader />
        </div>
      }
    >
      <CompresserFromQuery />
    </Suspense>
  );
}
