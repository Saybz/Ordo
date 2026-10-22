'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import { FileText, RotateCcw } from 'lucide-react';
import type { CorbeilleItem } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import {
  useRegisterPageRefresh,
  useRefreshShellBadge,
} from '@/components/shell/app-shell';
import { EmptyState } from '@/components/ui/empty-state';
import { SimpleListSkeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast-provider';
import { listCorbeille, restoreDocument } from '@/lib/api/corbeille';
import { corbeilleOriginLabel, purgeDelayLabel } from '@/lib/corbeille';
import { tapHaptic } from '@/lib/haptic';
import { useWhen } from '@/lib/use-when';

export default function CorbeillePage() {
  const { user } = useAuth();
  const [items, setItems] = useState<CorbeilleItem[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setState('loading');
    try {
      setItems(await listCorbeille());
      setState('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
      setState('error');
    }
  }, []);

  const refreshQuiet = useCallback(async () => {
    try {
      setItems(await listCorbeille());
    } catch {
      // garde l'état affiché
    }
  }, []);

  useWhen(Boolean(user), load);

  useRegisterPageRefresh(() => {
    void refreshQuiet();
  });
  return (
    <>
      <h1 className="mb-2 hidden text-2xl font-semibold text-[var(--text-primary)] md:block md:text-3xl">
        Corbeille
      </h1>
      <p className="mb-6 text-sm text-[var(--text-secondary)]">
        Les documents supprimés restent ici 30 jours, puis sont détruits
        définitivement. Restaurer les remet à leur emplacement.
      </p>

      {state === 'loading' ? (
        <SimpleListSkeleton />
      ) : state === 'error' ? (
        <p className="text-[var(--status-error)]" role="alert">
          {error}
        </p>
      ) : items.length === 0 ? (
        <EmptyState
          message="La Corbeille est vide."
          action={{ label: 'Mes documents', href: '/documents' }}
        />
      ) : (
        <ul className="ordo-list-stagger flex flex-col gap-2">
          {items.map((item) => (
            <CorbeilleRow
              key={item.id}
              item={item}
              onRestored={() =>
                setItems((current) => current.filter((i) => i.id !== item.id))
              }
            />
          ))}
        </ul>
      )}
    </>
  );
}

/** Sous `AppShell` pour rafraîchir le badge À vérifier après restauration. */
function CorbeilleRow({
  item,
  onRestored,
}: {
  item: CorbeilleItem;
  onRestored: () => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const refreshBadge = useRefreshShellBadge();
  const [pending, setPending] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const origin = corbeilleOriginLabel(item.folderName);

  async function restore() {
    setPending(true);
    setError(null);
    try {
      await restoreDocument(item.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Restauration impossible');
      setPending(false);
      return;
    }
    tapHaptic();
    refreshBadge();
    setLeaving(true);
    await new Promise((r) => window.setTimeout(r, 180));
    onRestored();
    toast({
      message: `« ${item.title} » restauré dans ${origin}`,
      action: {
        label: 'Ouvrir',
        onSelect: () => router.push(`/documents/${item.id}`),
      },
    });
  }

  return (
    <li
      className={`flex items-center gap-3 rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-3 md:px-5 ${
        leaving ? 'ordo-list-item-out' : ''
      }`}
    >
      <span
        aria-hidden
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--background-subtle)] text-[var(--icon-default)]"
      >
        <FileText className="h-4 w-4" strokeWidth={1.75} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-[var(--text-primary)]">
          {item.title}
        </p>
        <p className="text-xs text-[var(--text-tertiary)]">
          <span className="block truncate md:inline">Dans {origin}</span>
          <span className="hidden md:inline"> · </span>
          <span className="block md:inline">
            {purgeDelayLabel(item.purgeAt)}
          </span>
        </p>
        {error ? (
          <p className="text-xs text-[var(--status-error)]" role="alert">
            {error}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={() => void restore()}
        disabled={pending}
        aria-label={`Restaurer ${item.title}`}
        className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] disabled:opacity-60 sm:px-4"
      >
        <RotateCcw className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        <span className="hidden sm:inline">
          {pending ? 'Restauration…' : 'Restaurer'}
        </span>
      </button>
    </li>
  );
}
