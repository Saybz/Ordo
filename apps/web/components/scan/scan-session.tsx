'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, ImagePlus, Upload } from 'lucide-react';
import { ImportRangementDialog } from '@/components/documents/import-rangement-dialog';
import { ScanCrop } from '@/components/scan/scan-crop';
import { ScanPagesList } from '@/components/scan/scan-pages-list';
import { useToast } from '@/components/ui/toast-provider';
import { uploadDocument } from '@/lib/api/documents';
import { tapHaptic } from '@/lib/haptic';
import { assembleScanPdf } from '@/lib/scan/assemble-pdf';
import {
  cropAndEncodeJpeg,
  loadImageElement,
  type CropRect,
  type LoadedScanImage,
  type ScanEnhance,
  type ScanImageSource,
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

type PendingCrop = LoadedScanImage;

function defaultScanTitle(): string {
  return `Scan ${new Date().toISOString().slice(0, 10)}`;
}

/** UUID-ish local : `randomUUID` manque en HTTP (LAN mobile / Safari). */
function newId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.getRandomValues === 'function'
  ) {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6]! & 0x0f) | 0x40;
    bytes[8] = (bytes[8]! & 0x3f) | 0x80;
    const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  return `scan-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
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
  const router = useRouter();
  const toast = useToast();
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [pages, setPages] = useState<ScanPage[]>([]);
  const [title, setTitle] = useState(defaultScanTitle);
  const [pending, setPending] = useState<PendingCrop | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [proposedId, setProposedId] = useState<string | null>(null);
  const pendingRef = useRef<PendingCrop | null>(null);
  const pagesRef = useRef<ScanPage[]>([]);

  useEffect(() => {
    pendingRef.current = pending;
  }, [pending]);

  useEffect(() => {
    pagesRef.current = pages;
  }, [pages]);

  useEffect(() => {
    return () => {
      pendingRef.current?.revoke();
      for (const page of pagesRef.current) {
        URL.revokeObjectURL(page.previewUrl);
      }
    };
  }, []);

  function clearPending() {
    setPending((prev) => {
      prev?.revoke();
      return null;
    });
  }

  async function onPick(fileList: FileList | null) {
    const file = fileList?.[0];
    if (!file || busy) return;
    setError(null);
    setBusy(true);
    try {
      setPending((prev) => {
        prev?.revoke();
        return null;
      });
      const loaded = await loadImageElement(file);
      setPending(loaded);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lecture impossible.');
    } finally {
      setBusy(false);
      if (cameraRef.current) cameraRef.current.value = '';
      if (galleryRef.current) galleryRef.current.value = '';
    }
  }

  async function confirmCrop(
    crop: CropRect,
    enhance: ScanEnhance,
    source: ScanImageSource,
  ) {
    if (!pending) return;
    const current = pending;
    setBusy(true);
    setError(null);
    try {
      const jpeg = await cropAndEncodeJpeg(source, crop, { enhance });
      const previewUrl = URL.createObjectURL(jpeg);
      setPages((prev) => [...prev, { id: newId(), previewUrl, jpeg }]);
      current.revoke();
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
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Indiquez un titre pour le Document.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { file } = await assembleScanPdf(pages.map((p) => p.jpeg));
      const created = await uploadDocument(file, {
        folderId,
        title: trimmed,
      });
      tapHaptic();
      for (const p of pages) URL.revokeObjectURL(p.previewUrl);
      setPages([]);
      setTitle(defaultScanTitle());
      onUploaded?.();
      if (proposeOnUpload && !folderId) {
        setProposedId(created.id);
      } else {
        toast({
          message: `« ${created.title} » importé`,
          action: {
            label: 'Ouvrir',
            onSelect: () => router.push(`/documents/${created.id}`),
          },
        });
        onDone?.();
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Import impossible.';
      setError(message);
      toast({ message });
    } finally {
      setBusy(false);
    }
  }

  if (pending) {
    return (
      <ScanCrop
        image={pending.image}
        onCancel={clearPending}
        onConfirm={(crop, enhance, source) =>
          void confirmCrop(crop, enhance, source)
        }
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
        <ScanPagesList pages={pages} onMove={movePage} onRemove={removePage} />
      )}

      {pages.length > 0 ? (
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="text-[var(--text-secondary)]">
            Titre du Document
          </span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={busy}
            maxLength={200}
            autoComplete="off"
            placeholder={defaultScanTitle()}
            className="rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 py-2.5 text-[var(--text-primary)] outline-none focus:border-[var(--action-primary)] disabled:opacity-60"
          />
        </label>
      ) : null}

      <button
        type="button"
        disabled={pages.length === 0 || busy || !title.trim()}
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
