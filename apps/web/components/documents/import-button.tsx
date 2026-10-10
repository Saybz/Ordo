'use client';

import { useRef } from 'react';
import { FilePlus } from 'lucide-react';
import { uploadDocument } from '@/lib/api/documents';

type ImportButtonProps = {
  /** Absent = racine. Présent = le Document est rangé uniquement dans ce Folder. */
  folderId?: string;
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
  onUploaded,
  variant = 'primary',
}: ImportButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  async function onFileChange(fileList: FileList | null) {
    const file = fileList?.[0];
    if (!file) return;
    try {
      await uploadDocument(file, { folderId });
      onUploaded?.();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Import impossible.');
    } finally {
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
        className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium sm:px-4 ${variantClass[variant]}`}
        title={
          folderId
            ? 'Importer dans ce dossier'
            : 'Importer dans la bibliothèque'
        }
      >
        <FilePlus className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        <span className="hidden sm:inline">Importer</span>
      </button>
    </>
  );
}
