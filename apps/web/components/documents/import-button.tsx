'use client';

import { useRef, useState } from 'react';
import { FilePlus } from 'lucide-react';
import { ImportRangementDialog } from '@/components/documents/import-rangement-dialog';
import { uploadDocument } from '@/lib/api/documents';

type ImportButtonProps = {
  /** Absent = racine. Présent = le Document est rangé uniquement dans ce Folder. */
  folderId?: string;
  /**
   * Après un import à la racine, ouvre la fenêtre de rangement.
   * Réservé au bouton de la barre du haut.
   */
  proposeOnUpload?: boolean;
  onUploaded?: () => void;
  variant?: 'primary' | 'secondary';
};

const variantClass = {
  primary:
    'bg-[var(--action-primary)] text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)]',
  secondary:
    'border border-[var(--border-default)] bg-[var(--background-elevated)] text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]',
};

export function ImportButton({
  folderId,
  proposeOnUpload = false,
  onUploaded,
  variant = 'primary',
}: ImportButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [proposedId, setProposedId] = useState<string | null>(null);

  async function onFileChange(fileList: FileList | null) {
    const file = fileList?.[0];
    if (!file || uploading) return;
    setUploading(true);
    try {
      const created = await uploadDocument(file, { folderId });
      onUploaded?.();
      if (proposeOnUpload && !folderId) setProposedId(created.id);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Import impossible.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        onChange={(e) => void onFileChange(e.target.files)}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        aria-label="Importer"
        disabled={uploading}
        className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-60 sm:px-4 ${variantClass[variant]}`}
        title={
          folderId
            ? 'Importer dans ce dossier'
            : 'Importer dans la bibliothèque'
        }
      >
        <FilePlus className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        <span className="hidden sm:inline">
          {uploading ? 'Import…' : 'Importer'}
        </span>
      </button>
      {proposedId ? (
        <ImportRangementDialog
          documentId={proposedId}
          onClose={() => {
            setProposedId(null);
            onUploaded?.();
          }}
        />
      ) : null}
    </>
  );
}
