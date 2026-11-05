'use client';

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import Link from 'next/link';
import { Pencil } from 'lucide-react';

type InlineRenameProps = {
  value: string;
  editing: boolean;
  onStart: () => void;
  onCancel: () => void;
  onSave: (next: string) => void | Promise<void>;
  /** Si fourni : le titre est un lien hors édition. */
  href?: string;
  displayClassName?: string;
  renameLabel?: string;
  showIcon?: boolean;
  /** Classes sur le bouton crayon (ex. `hidden md:flex` si Renommer est dans un ⋮ mobile). */
  iconClassName?: string;
};

/**
 * Titre → champ (bordure basse seulement) au rename.
 * Entrée enregistre, Échap annule, blur enregistre si changé.
 */
export function InlineRename({
  value,
  editing,
  onStart,
  onCancel,
  onSave,
  href,
  displayClassName = 'font-medium text-[var(--text-primary)]',
  renameLabel = 'Renommer',
  showIcon = true,
  iconClassName = '',
}: InlineRenameProps) {
  if (editing) {
    return (
      <RenameField
        key={value}
        value={value}
        onCancel={onCancel}
        onSave={onSave}
        displayClassName={displayClassName}
        renameLabel={renameLabel}
      />
    );
  }

  const label = (
    <span
      className={`min-w-0 ${showIcon ? 'truncate' : 'block w-full'} ${displayClassName}`}
    >
      {value}
    </span>
  );

  return (
    <span
      className={
        showIcon
          ? /* w-fit : crayon collé au titre, pas poussé en bout de ligne. */
            'group/rename inline-flex max-w-full min-w-0 items-center gap-1'
          : /* block : laisse line-clamp / truncate agir (flex casse le clamp). */
            'group/rename block w-full min-w-0'
      }
    >
      {href ? (
        <Link
          href={href}
          className={`min-w-0 hover:text-[var(--text-brand)] ${showIcon ? 'min-w-0 truncate' : 'block w-full'}`}
        >
          {label}
        </Link>
      ) : (
        label
      )}
      {showIcon ? (
        <button
          type="button"
          aria-label={renameLabel}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onStart();
          }}
          className={`flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--icon-default)] opacity-70 hover:bg-[var(--background-subtle)] hover:opacity-100 md:opacity-0 md:group-hover/rename:opacity-100 ${iconClassName}`}
        >
          <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
        </button>
      ) : null}
    </span>
  );
}

function RenameField({
  value,
  onCancel,
  onSave,
  displayClassName,
  renameLabel,
}: {
  value: string;
  onCancel: () => void;
  onSave: (next: string) => void | Promise<void>;
  displayClassName: string;
  renameLabel: string;
}) {
  const [draft, setDraft] = useState(value);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = window.setTimeout(() => {
      const el = inputRef.current;
      if (!el) return;
      el.focus();
      el.select();
    }, 20);
    return () => window.clearTimeout(t);
  }, []);

  async function commit() {
    const trimmed = draft.trim();
    if (!trimmed) {
      setError('Le nom est requis.');
      inputRef.current?.focus();
      return;
    }
    if (trimmed === value.trim()) {
      onCancel();
      return;
    }
    setPending(true);
    setError(null);
    try {
      await onSave(trimmed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de renommer');
      setPending(false);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      onCancel();
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void commit();
  }

  return (
    <form onSubmit={onSubmit} className="min-w-0 flex-1">
      <input
        ref={inputRef}
        value={draft}
        disabled={pending}
        maxLength={200}
        aria-label={renameLabel}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => void commit()}
        className={`w-full min-w-0 border-0 border-b border-[var(--action-primary)] bg-transparent px-0 py-0.5 outline-none ${displayClassName}`}
      />
      {error ? (
        <p className="mt-0.5 text-xs text-[var(--status-error)]" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
