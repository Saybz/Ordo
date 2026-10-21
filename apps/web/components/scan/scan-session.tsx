'use client';

import { useRef, useState } from 'react';
import { Camera, GripVertical, ImagePlus, Trash2, Upload } from 'lucide-react';
import { ImportRangementDialog } from '@/components/documents/import-rangement-dialog';
import { ScanCrop } from '@/components/scan/scan-crop';
import { uploadDocument } from '@/lib/api/documents';
import { assembleScanPdf } from '@/lib/scan/assemble-pdf';
import {
  cropAndEncodeJpeg,
  loadImageElement,
  type CropRect,
} from '@/lib/scan/image';

export type ScanPage = {
  id: string;
  /** Aperçu object URL. */
  previewUrl: string;
  jpeg: Blob;
};

type ScanSessionProps = {
  folderId?: string;
  /** Après import à la racine : dialog de rangement. */
  proposeOnUpload?: boolean;
  onUploaded?: () => void;
  onDone?: () => void;
};

type PendingCrop = {
  image: HTMLImageElement;
};

function newId(): string {
  return crypto.randomUUID();
}

/**
 * Session de scan : capture / galerie → recadrage → pages → PDF → import.
 */
export function ScanSession({
  folderId,
  proposeOnUpload = false,
  onUploaded,
  onDone,
}: ScanSessionProps) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [pages, setPages] = useState<ScanPage[]>([]);
  const [pending, setPending] = useState<PendingCrop | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [proposedId, setProposedId] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  async function onPick(fileList: FileList | null) {
    const file = fileList?.[0];
    if (!file || busy) return;
    setError(null);
    setBusy(true);
    try {
      const image = await loadImageElement(file);
      setPending({ image });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lecture impossible.');
    } finally {
      setBusy(false);
      if (cameraRef.current) cameraRef.current.value = '';
      if (galleryRef.current) galleryRef.current.value = '';
    }
  }

  async function confirmCrop(crop: CropRect) {
    if (!pending) return;
    setBusy(true);
    setError(null);
    try {
      const jpeg = await cropAndEncodeJpeg(pending.image, crop);
      const previewUrl = URL.createObjectURL(jpeg);
      setPages((prev) => [...prev, { id: newId(), previewUrl, jpeg }]);
      setPending(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Recadrage impossible.');
    } finally {
      setBusy(false);
    }
  }

  function removePage(id: string) {
    setPages((prev) => {
      const next = prev.filter((p) => p.id !== id);
      const removed = prev.find((p) => p.id === id);
      if (removed) URL.revokeObjectURL(removed.previewUrl);
      return next;
    });
  }

  function movePage(from: number, to: number) {
    if (to < 0 || to >= pages.length || from === to) return;
    setPages((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      if (!item) return prev;
      next.splice(to, 0, item);
      return next;
    });
  }

  async function finish() {
    if (pages.length === 0 || busy) return;
    setBusy(true);
    setError(null);
    try {
      const { file } = await assembleScanPdf(pages.map((p) => p.jpeg));
      const created = await uploadDocument(file, {
        folderId,
        title: file.name.replace(/\.pdf$/i, ''),
      });
      for (const p of pages) URL.revokeObjectURL(p.previewUrl);
      setPages([]);
      onUploaded?.();
      if (proposeOnUpload && !folderId) {
        setProposedId(created.id);
      } else {
        onDone?.();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import impossible.');
    } finally {
      setBusy(false);
    }
  }

  if (pending) {
    return (
      <ScanCrop
        image={pending.image}
        onCancel={() => setPending(null)}
        onConfirm={(crop) => void confirmCrop(crop)}
      />
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--text-primary)] md:text-3xl">
          Scanner
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Photographiez ou choisissez des pages, recadrez, puis importez un
          Document PDF.
        </p>
      </div>

      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => void onPick(e.target.files)}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/*"
        className="hidden"
        onChange={(e) => void onPick(e.target.files)}
      />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => cameraRef.current?.click()}
          className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--action-primary)] px-4 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:opacity-60"
        >
          <Camera className="h-4 w-4" strokeWidth={1.75} aria-hidden />
          Appareil photo
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => galleryRef.current?.click()}
          className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] disabled:opacity-60"
        >
          <ImagePlus className="h-4 w-4" strokeWidth={1.75} aria-hidden />
          Galerie
        </button>
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-xl bg-[var(--status-error-subtle)] px-4 py-3 text-sm text-[var(--status-error)]"
        >
          {error}
        </p>
      ) : null}

      {pages.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-default)] bg-[var(--background-elevated)] px-6 py-12 text-center text-sm text-[var(--text-tertiary)]">
          Aucune page pour l’instant. Prenez une photo ou choisissez une image.
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {pages.map((page, index) => (
            <li
              key={page.id}
              draggable
              onDragStart={() => setDragIndex(index)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null) movePage(dragIndex, index);
                setDragIndex(null);
              }}
              className="flex items-center gap-3 rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] p-3"
            >
              <span
                className="text-[var(--text-tertiary)]"
                aria-hidden
                title="Glisser pour réordonner"
              >
                <GripVertical className="h-4 w-4" strokeWidth={1.75} />
              </span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={page.previewUrl}
                alt={`Page ${index + 1}`}
                className="h-16 w-12 shrink-0 rounded-md object-cover"
              />
              <span className="flex-1 text-sm font-medium text-[var(--text-primary)]">
                Page {index + 1}
              </span>
              <button
                type="button"
                aria-label={`Supprimer la page ${index + 1}`}
                onClick={() => removePage(page.id)}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-[var(--status-error)] hover:bg-[var(--status-error-subtle)]"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        disabled={pages.length === 0 || busy}
        onClick={() => void finish()}
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--action-primary)] px-4 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Upload className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        {busy
          ? 'Import…'
          : pages.length === 0
            ? 'Importer le scan'
            : `Importer ${pages.length} page${pages.length > 1 ? 's' : ''}`}
      </button>

      {proposedId ? (
        <ImportRangementDialog
          documentId={proposedId}
          onClose={() => {
            setProposedId(null);
            onDone?.();
          }}
        />
      ) : null}
    </div>
  );
}
