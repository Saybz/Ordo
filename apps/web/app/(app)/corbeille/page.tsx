'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import { FileText, RotateCcw, Trash2 } from 'lucide-react';
import type { CorbeilleItem } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import {
  useRegisterPageRefresh,
  useRefreshShellBadge,
} from '@/components/shell/app-shell';
import { EmptyState } from '@/components/ui/empty-state';
import { Modal } from '@/components/ui/modal';
import { SimpleListSkeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast-provider';
import {
  emptyCorbeille,
  listCorbeille,
  restoreDocument,
} from '@/lib/api/corbeille';
import { corbeilleOriginLabel, purgeDelayLabel } from '@/lib/corbeille';
import { tapHaptic, warnHaptic } from '@/lib/haptic';
import { useWhen } from '@/lib/use-when';
import { pageMeasure } from '@/lib/page-measure';

const btnSecondary =
  'rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]';

export default function CorbeillePage() {
  const { user } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState<CorbeilleItem[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [emptyOpen, setEmptyOpen] = useState(false);
  const [emptyPending, setEmptyPending] = useState(false);
  const [emptyError, setEmptyError] = useState<string | null>(null);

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

  async function confirmEmpty() {
    setEmptyPending(true);
    setEmptyError(null);
    try {
      const result = await emptyCorbeille();
      warnHaptic();
      setEmptyOpen(false);
      setItems([]);
      toast({
        message:
          result.failed > 0
            ? `${result.purged} document${result.purged === 1 ? '' : 's'} détruit${result.purged === 1 ? '' : 's'} · ${result.failed} échec${result.failed === 1 ? '' : 's'}`
            : result.purged === 0
              ? 'La Corbeille était déjà vide'
              : result.purged === 1
                ? '1 document détruit définitivement'
                : `${result.purged} documents détruits définitivement`,
      });
    } catch (err) {
      setEmptyError(
        err instanceof Error ? err.message : 'Impossible de vider la Corbeille',
      );
    } finally {
      setEmptyPending(false);
    }
  }

  const showEmpty =
    state === 'ready' && items.length > 0 && user?.role !== 'demo';

  return (
    <div className={pageMeasure.list}>

      <div className="mb-2 flex flex-wrap items-end justify-between gap-3 md:mb-2">
        <h1 className="hidden text-2xl font-semibold text-[var(--text-primary)] md:block md:text-3xl">
          Corbeille
        </h1>
        {showEmpty ? (
          <button
            type="button"
            onClick={() => {
              setEmptyError(null);
              setEmptyOpen(true);
            }}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-[var(--status-error)] px-3 text-sm font-medium text-[var(--status-error)] hover:bg-[var(--status-error-subtle)]"
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden />
            Vider la Corbeille
          </button>
        ) : null}
      </div>
      <p className="mb-6 text-sm text-[var(--text-secondary)]">
        Les documents supprimés restent ici 30 jours, puis sont détruits
        définitivement. Restaurer les remet à leur emplacement. Vider détruit
        tout de suite, sans restauration possible.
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

      {emptyOpen ? (
        <Modal
          open
          title="Vider la Corbeille"
          onClose={() => {
            if (!emptyPending) setEmptyOpen(false);
          }}
        >
          <div className="space-y-4">
            <p className="text-sm text-[var(--text-secondary)]">
              {items.length === 1
                ? '1 document sera détruit définitivement.'
                : `${items.length} documents seront détruits définitivement.`}{' '}
              Cette action est irréversible — pas de restauration ensuite.
            </p>
            {emptyError ? (
              <p className="text-sm text-[var(--status-error)]" role="alert">
                {emptyError}
              </p>
            ) : null}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className={btnSecondary}
                onClick={() => setEmptyOpen(false)}
                disabled={emptyPending}
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => void confirmEmpty()}
                className="rounded-xl bg-[var(--status-error)] px-4 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
                disabled={emptyPending}
                autoFocus
              >
                {emptyPending ? 'Destruction…' : 'Tout détruire'}
              </button>
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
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
