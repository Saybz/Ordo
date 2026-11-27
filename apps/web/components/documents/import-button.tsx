'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { File, FilePlus, ScanLine } from 'lucide-react';
import { ImportRangementDialog } from '@/components/documents/import-rangement-dialog';
import { RowMenu } from '@/components/ui/row-menu';
import { useToast } from '@/components/ui/toast-provider';
import { uploadDocument } from '@/lib/api/documents';
import { tapHaptic } from '@/lib/haptic';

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
  /** Mode sélection bibliothèque : pas d’import structurel. */
  disabled?: boolean;
};

const variantClass = {
  primary:
    'bg-[var(--action-primary)] text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)]',
  secondary:
    'border border-[var(--border-default)] bg-[var(--background-elevated)] text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]',
};

/**
 * Importer ouvre un menu : Scanner (photos → PDF) ou Fichier (PDF/image déjà sur l’appareil).
 */
export function ImportButton({
  folderId,
  proposeOnUpload = false,
  onUploaded,
  variant = 'primary',
  disabled = false,
}: ImportButtonProps) {
  const router = useRouter();
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [proposedId, setProposedId] = useState<string | null>(null);

  async function onFileChange(fileList: FileList | null) {
    const file = fileList?.[0];
    if (!file || uploading) return;
    setUploading(true);
    try {
      const created = await uploadDocument(file, { folderId });
      tapHaptic();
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
      }
    } catch (err) {
      toast({
        message: err instanceof Error ? err.message : 'Import impossible.',
      });
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  const triggerClass = `inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-60 sm:px-4 ${variantClass[variant]}`;

  if (disabled) {
    return (
      <button
        type="button"
        disabled
        aria-label="Importer"
        title="Indisponible en mode sélection"
        className={`${triggerClass} opacity-50`}
      >
        <FilePlus className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        <span className="hidden sm:inline">Importer</span>
      </button>
    );
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => void onFileChange(e.target.files)}
      />
      <RowMenu
        label="Importer"
        className="shrink-0"
        trigger={{
          className: `${triggerClass}${uploading ? ' pointer-events-none opacity-60' : ''}`,
          content: (
            <>
              <FilePlus className="h-4 w-4" strokeWidth={1.75} aria-hidden />
              <span className="hidden sm:inline">
                {uploading ? 'Import…' : 'Importer'}
              </span>
            </>
          ),
        }}
        items={[
          {
            label: 'Scanner',
            icon: <ScanLine className="h-4 w-4 shrink-0" aria-hidden />,
            onSelect: () => {
              router.push(
                folderId ? `/scanner?folderId=${folderId}` : '/scanner',
              );
            },
          },
          {
            label: 'Fichier',
            icon: <File className="h-4 w-4 shrink-0" aria-hidden />,
            onSelect: () => inputRef.current?.click(),
          },
        ]}
      />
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
