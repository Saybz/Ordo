'use client';

import { useRef } from 'react';
import { CirclePlus, FilePlus, Sparkles } from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import { uploadDocument } from '@/lib/api/documents';

type TopBarProps = {
  onUploaded?: () => void;
};

export function TopBar({ onUploaded }: TopBarProps) {
  const { user, signOut } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);

  async function onFileChange(fileList: FileList | null) {
    const file = fileList?.[0];
    if (!file) return;
    try {
      await uploadDocument(file);
      onUploaded?.();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Import impossible.');
    } finally {
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <header className="flex h-20 items-center gap-4 border-b border-[var(--border-default)] bg-[var(--background-elevated)] px-6">
      <div className="flex items-center gap-2">
        <span
          aria-hidden
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--action-primary)] text-[var(--text-on-brand)]"
        >
          <Sparkles className="h-4 w-4" strokeWidth={2} />
        </span>
        <span className="text-lg font-semibold text-[var(--text-primary)]">
          Ordo
        </span>
      </div>

      <div className="mx-auto flex w-full max-w-xl items-center rounded-full border border-[var(--ai-border)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm text-[var(--text-tertiary)]">
        <CirclePlus
          aria-hidden
          className="mr-2 h-4 w-4 shrink-0 text-[var(--ai-default)]"
          strokeWidth={1.75}
        />
        Demander à Ordo…
      </div>

      <input
        ref={inputRef}
        type="file"
        className="hidden"
        onChange={(e) => void onFileChange(e.target.files)}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-[var(--action-primary)] px-4 py-2.5 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)]"
      >
        <FilePlus className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        Importer
      </button>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={() => void signOut()}
          className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          title="Se déconnecter"
        >
          {user?.displayName ?? '…'}
        </button>
        <span
          aria-hidden
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--background-subtle)] text-xs font-medium text-[var(--text-secondary)]"
        >
          {(user?.displayName ?? '?').slice(0, 1).toUpperCase()}
        </span>
      </div>
    </header>
  );
}
