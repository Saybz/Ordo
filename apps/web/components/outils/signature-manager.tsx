'use client';

import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { SignatureSummary } from '@ordo/shared-types';
import { signatureLimits } from '@ordo/shared-types';
import { SignaturePad } from '@/components/outils/signature-pad';
import { Modal } from '@/components/ui/modal';
import { OrdoLoader } from '@/components/ui/ordo-loader';
import { useToast } from '@/components/ui/toast-provider';
import { ApiError } from '@/lib/api/client';
import {
  createSignature,
  deleteSignature,
  downloadSignature,
  listSignatures,
  updateSignature,
} from '@/lib/api/signatures';
import { useWhen } from '@/lib/use-when';

const btnPrimary =
  'inline-flex h-10 cursor-pointer items-center justify-center rounded-xl bg-[var(--action-primary)] px-4 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60';

const btnSecondary =
  'inline-flex h-10 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] disabled:opacity-60';

function errMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return fallback;
}

type SignatureManagerProps = {
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onListChange?: (list: SignatureSummary[]) => void;
};

type CreateFormProps = {
  label: string;
  onLabel: (value: string) => void;
  pending: boolean;
  padKey: number;
  onPadReady: (fn: () => Promise<Blob | null>) => void;
  onSavePad: () => void;
  onImport: () => void;
  fileRef: React.RefObject<HTMLInputElement | null>;
  onFile: (file: File | undefined) => void;
};

function CreateSignatureForm({
  label,
  onLabel,
  pending,
  padKey,
  onPadReady,
  onSavePad,
  onImport,
  fileRef,
  onFile,
}: CreateFormProps) {
  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-sm text-[var(--text-secondary)]">
        Nom
        <input
          value={label}
          onChange={(e) => onLabel(e.target.value)}
          maxLength={80}
          className="rounded-xl border border-[var(--border-default)] bg-[var(--background-subtle)] px-4 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--text-brand)]"
        />
      </label>
      <SignaturePad key={padKey} onReady={onPadReady} />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={btnPrimary}
          disabled={pending}
          onClick={onSavePad}
        >
          Enregistrer
        </button>
        <button
          type="button"
          className={btnSecondary}
          disabled={pending}
          onClick={onImport}
        >
          Importer un PNG
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/png"
          className="hidden"
          onChange={(e) => onFile(e.target.files?.[0])}
        />
      </div>
    </div>
  );
}

/**
 * Signatures dans Signer : liste compacte si déjà créées ;
 * zone de dessin seulement à la première création ou via modal.
 */
export function SignatureManager({
  selectedId,
  onSelect,
  onListChange,
}: SignatureManagerProps) {
  const toast = useToast();
  const [items, setItems] = useState<SignatureSummary[] | null>(null);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [label, setLabel] = useState('Signature principale');
  const [pending, setPending] = useState(false);
  const [padKey, setPadKey] = useState(0);
  const [creating, setCreating] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [renamePending, setRenamePending] = useState(false);
  const [deleting, setDeleting] = useState<SignatureSummary | null>(null);
  const [deletePending, setDeletePending] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const toPngRef = useRef<(() => Promise<Blob | null>) | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const renameSkipBlurRef = useRef(false);

  const reload = useCallback(async () => {
    const list = await listSignatures();
    setItems(list);
    onListChange?.(list);
    const next: Record<string, string> = {};
    await Promise.all(
      list.map(async (sig) => {
        try {
          const { url } = await downloadSignature(sig.id);
          next[sig.id] = url;
        } catch {
          /* aperçu optionnel */
        }
      }),
    );
    setPreviews(next);
    return list;
  }, [onListChange]);

  const boot = useCallback(() => {
    void reload().catch((error) => {
      setItems([]);
      onListChange?.([]);
      toast({
        message: errMessage(error, 'Impossible de charger les signatures.'),
      });
    });
  }, [onListChange, reload, toast]);

  useWhen(true, boot);

  useEffect(() => {
    if (!items?.length) {
      if (selectedId) onSelect(null);
      return;
    }
    if (!selectedId || !items.some((s) => s.id === selectedId)) {
      onSelect(items[0].id);
    }
  }, [items, onSelect, selectedId]);

  const afterCreated = async (createdId?: string) => {
    const list = await reload();
    const pick = createdId ?? list[0]?.id ?? null;
    onSelect(pick);
    setLabel('Signature principale');
    setPadKey((k) => k + 1);
    setCreating(false);
    toast({ message: 'Signature enregistrée.' });
  };

  const saveBlob = async (blob: Blob, name: string) => {
    setPending(true);
    try {
      const file = new File([blob], `${name || 'signature'}.png`, {
        type: 'image/png',
      });
      const created = await createSignature(file, name);
      await afterCreated(created.id);
    } catch (error) {
      toast({ message: errMessage(error, 'Enregistrement impossible.') });
    } finally {
      setPending(false);
    }
  };

  const onSavePad = () => {
    void (async () => {
      const blob = await toPngRef.current?.();
      if (!blob) {
        toast({ message: 'Tracez d’abord votre signature.' });
        return;
      }
      await saveBlob(blob, label);
    })();
  };

  const onFile = (file: File | undefined) => {
    if (!file) return;
    if (file.type !== 'image/png') {
      toast({ message: 'Utilisez un PNG transparent.' });
      return;
    }
    void (async () => {
      setPending(true);
      try {
        const created = await createSignature(file, label);
        await afterCreated(created.id);
      } catch (error) {
        toast({ message: errMessage(error, 'Enregistrement impossible.') });
      } finally {
        setPending(false);
        if (fileRef.current) fileRef.current.value = '';
      }
    })();
  };

  const startRename = (sig: SignatureSummary) => {
    onSelect(sig.id);
    setRenamingId(sig.id);
    setRenameValue(sig.label);
    window.setTimeout(() => {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    }, 0);
  };

  const cancelRename = () => {
    setRenamingId(null);
    setRenameValue('');
  };

  const commitRename = async () => {
    if (!renamingId || renamePending) return;
    const id = renamingId;
    const next = renameValue.trim();
    const current = items?.find((s) => s.id === id);
    if (!next) {
      toast({ message: 'Le nom est requis.' });
      renameInputRef.current?.focus();
      return;
    }
    if (current && next === current.label) {
      renameSkipBlurRef.current = true;
      cancelRename();
      return;
    }
    setRenamePending(true);
    try {
      await updateSignature(id, { label: next });
      await reload();
      renameSkipBlurRef.current = true;
      cancelRename();
    } catch (error) {
      toast({ message: errMessage(error, 'Renommage impossible.') });
    } finally {
      setRenamePending(false);
    }
  };

  const askDelete = (sig: SignatureSummary) => {
    setDeleteError(null);
    setDeleting(sig);
  };

  const confirmDelete = async () => {
    if (!deleting || deletePending) return;
    const sig = deleting;
    if (renamingId === sig.id) cancelRename();
    setDeletePending(true);
    setDeleteError(null);
    try {
      await deleteSignature(sig.id);
      const list = await reload();
      if (selectedId === sig.id) {
        onSelect(list[0]?.id ?? null);
      }
      setDeleting(null);
      toast({ message: 'Signature supprimée.' });
    } catch (error) {
      setDeleteError(errMessage(error, 'Suppression impossible.'));
    } finally {
      setDeletePending(false);
    }
  };

  const atCap = (items?.length ?? 0) >= signatureLimits.maxPerUser;
  const onPadReady = useCallback((fn: () => Promise<Blob | null>) => {
    toPngRef.current = fn;
  }, []);

  const openCreate = () => {
    setLabel('Signature principale');
    setPadKey((k) => k + 1);
    setCreating(true);
  };

  const createForm = (
    <CreateSignatureForm
      label={label}
      onLabel={setLabel}
      pending={pending}
      padKey={padKey}
      onPadReady={onPadReady}
      onSavePad={onSavePad}
      onImport={() => fileRef.current?.click()}
      fileRef={fileRef}
      onFile={onFile}
    />
  );

  if (items === null) {
    return (
      <div className="flex justify-center py-6">
        <OrdoLoader size="sm" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-[var(--text-secondary)]">
          Tracez votre Signature une fois — elle sera réutilisable ensuite.
        </p>
        {createForm}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-wrap gap-2">
        {items.map((sig) => {
          const selected = sig.id === selectedId;
          const editing = renamingId === sig.id;
          return (
            <li
              key={sig.id}
              className="min-w-[14rem] max-w-[18rem] flex-1 sm:flex-none sm:w-[16rem]"
            >
              <div
                role={editing ? undefined : 'button'}
                tabIndex={editing ? undefined : 0}
                aria-pressed={editing ? undefined : selected}
                aria-label={editing ? undefined : `Choisir ${sig.label}`}
                onClick={() => {
                  if (!editing) onSelect(sig.id);
                }}
                onKeyDown={(e) => {
                  if (editing) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect(sig.id);
                  }
                }}
                className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition-colors ${
                  selected
                    ? 'border-[var(--text-brand)] bg-[var(--background-subtle)]'
                    : 'border-[var(--border-default)] hover:bg-[var(--background-subtle)]'
                }`}
              >
                <span className="flex h-12 w-[4.5rem] shrink-0 items-center justify-center rounded-lg bg-white">
                  {previews[sig.id] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={previews[sig.id]}
                      alt=""
                      className="max-h-10 max-w-[4rem] object-contain"
                    />
                  ) : (
                    <span className="text-[10px] text-[var(--text-tertiary)]">
                      …
                    </span>
                  )}
                </span>

                <div className="min-w-0 flex-1">
                  {editing ? (
                    <input
                      ref={renameInputRef}
                      value={renameValue}
                      maxLength={80}
                      disabled={renamePending}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onKeyDown={(e) => {
                        e.stopPropagation();
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void commitRename();
                        }
                        if (e.key === 'Escape') {
                          e.preventDefault();
                          renameSkipBlurRef.current = true;
                          cancelRename();
                        }
                      }}
                      onBlur={() => {
                        if (renameSkipBlurRef.current) {
                          renameSkipBlurRef.current = false;
                          return;
                        }
                        void commitRename();
                      }}
                      className="w-full rounded-lg border border-[var(--text-brand)] bg-white px-2 py-1 text-sm text-[var(--text-primary)] outline-none"
                      aria-label="Nouveau nom"
                    />
                  ) : (
                    <span className="block truncate text-sm font-medium text-[var(--text-primary)]">
                      {sig.label}
                    </span>
                  )}
                </div>

                {selected && !editing ? (
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--background-elevated)] hover:text-[var(--text-secondary)]"
                      aria-label={`Renommer ${sig.label}`}
                      title="Renommer"
                      onClick={(e) => {
                        e.stopPropagation();
                        startRename(sig);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden />
                    </button>
                    <button
                      type="button"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--background-elevated)] hover:text-[var(--status-error)]"
                      aria-label={`Supprimer ${sig.label}`}
                      title="Supprimer"
                      onClick={(e) => {
                        e.stopPropagation();
                        askDelete(sig);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </div>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>

      {!atCap ? (
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-10 w-fit cursor-pointer items-center gap-1.5 rounded-xl px-1 text-sm font-medium text-[var(--text-brand)] hover:underline"
        >
          <Plus className="h-4 w-4" aria-hidden />
          Nouvelle signature
        </button>
      ) : (
        <p className="text-sm text-[var(--text-tertiary)]">
          Maximum {signatureLimits.maxPerUser} signatures. Supprimez-en une pour
          en ajouter.
        </p>
      )}

      <Modal
        open={creating}
        title="Nouvelle signature"
        onClose={() => setCreating(false)}
        footer={
          <button
            type="button"
            className={btnSecondary}
            onClick={() => setCreating(false)}
          >
            Annuler
          </button>
        }
      >
        {createForm}
      </Modal>

      <Modal
        open={deleting !== null}
        title="Supprimer la signature"
        onClose={() => {
          if (!deletePending) {
            setDeleting(null);
            setDeleteError(null);
          }
        }}
        footer={
          <div className="flex w-full justify-end gap-2">
            <button
              type="button"
              className={btnSecondary}
              disabled={deletePending}
              onClick={() => {
                setDeleting(null);
                setDeleteError(null);
              }}
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={deletePending}
              autoFocus
              onClick={() => void confirmDelete()}
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-xl bg-[var(--status-error)] px-4 text-sm font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {deletePending ? 'Suppression…' : 'Supprimer'}
            </button>
          </div>
        }
      >
        <p className="text-sm text-[var(--text-secondary)]">
          <strong className="text-[var(--text-primary)]">
            {deleting?.label}
          </strong>{' '}
          sera définitivement retirée. Cette action est irréversible.
        </p>
        {deleteError ? (
          <p className="mt-3 text-sm text-[var(--status-error)]" role="alert">
            {deleteError}
          </p>
        ) : null}
      </Modal>
    </div>
  );
}
