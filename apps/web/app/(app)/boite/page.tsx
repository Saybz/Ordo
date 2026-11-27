'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useMemo, useState } from 'react';
import { Mail, Plus } from 'lucide-react';
import type {
  BoiteList,
  BoiteSummary,
  FolderSummary,
} from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { DemoFeatureGate } from '@/components/demo/demo-feature-gate';
import { RecentRow } from '@/components/documents/recent-row';
import { BoiteSkeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast-provider';
import {
  autoriserGmail,
  deconnecterBoite,
  listBoites,
  releverBoite,
  updateBoiteFolder,
} from '@/lib/api/boites';
import { listFolders } from '@/lib/api/folders';
import { buildFolderPathOptions } from '@/lib/folders-tree';
import { tapHaptic } from '@/lib/haptic';
import { pageMeasure } from '@/lib/page-measure';
import { useWhen } from '@/lib/use-when';

const btnPrimary =
  'inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--action-primary)] px-4 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60';

const linkQuiet =
  'cursor-pointer text-sm text-[var(--text-tertiary)] underline-offset-2 hover:text-[var(--text-secondary)] hover:underline disabled:cursor-not-allowed disabled:opacity-60';

const erreurs: Record<string, string> = {
  refus: 'La connexion a été annulée.',
  echange: "Ordo n'a pas pu terminer la connexion.",
  etat: 'La connexion a expiré. Recommencez.',
};

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString('fr-FR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function accountMeta(boite: BoiteSummary): string {
  if (boite.lastReleveAt) {
    const when = `Dernier relevé · ${formatWhen(boite.lastReleveAt)}`;
    if (boite.mailDocumentCount === 0) return when;
    if (boite.mailDocumentCount === 1) return `${when} · 1 document`;
    return `${when} · ${boite.mailDocumentCount} documents`;
  }
  return 'Jamais relevée';
}

/** Messages API techniques → formulation claire pour le bandeau. */
function softenBoiteError(raw: string): string {
  const key = raw.trim().toLowerCase();
  if (key.includes('token expired') || key.includes('session gmail')) {
    return 'Session Gmail expirée — reconnectez cette adresse.';
  }
  if (key.includes('not configured')) {
    return 'Gmail n’est pas encore configuré sur ce serveur.';
  }
  return raw;
}

export default function BoitePage() {
  return (
    <DemoFeatureGate>
      <Suspense>
        <BoiteContent />
      </Suspense>
    </DemoFeatureGate>
  );
}

function BoiteContent() {
  const { user } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const params = useSearchParams();
  const [list, setList] = useState<BoiteList | null>(null);
  const [folders, setFolders] = useState<FolderSummary[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const queryError = erreurs[params.get('erreur') ?? ''] ?? null;
  const justConnected = params.get('connectee') === '1';

  const folderOptions = useMemo(
    () => buildFolderPathOptions(folders),
    [folders],
  );

  const load = useCallback(async () => {
    setState('loading');
    try {
      const [boites, folderList] = await Promise.all([
        listBoites(),
        listFolders(),
      ]);
      setList(boites);
      setFolders(folderList);
      setState('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
      setState('error');
    }
  }, []);

  const refreshQuiet = useCallback(async () => {
    try {
      const [boites, folderList] = await Promise.all([
        listBoites(),
        listFolders(),
      ]);
      setList(boites);
      setFolders(folderList);
      setState('ready');
    } catch {
      /* garde l’état affiché */
    }
  }, []);

  useWhen(Boolean(user), load);

  async function onConnect() {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const { url } = await autoriserGmail();
      window.location.assign(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connexion impossible');
      setPending(false);
    }
  }

  async function onDisconnect(boiteId: string) {
    if (pending || busyId) return;
    setBusyId(boiteId);
    setError(null);
    try {
      await deconnecterBoite(boiteId);
      await refreshQuiet();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Déconnexion impossible');
    } finally {
      setBusyId(null);
    }
  }

  async function onFolderChange(boiteId: string, folderId: string | null) {
    if (pending || busyId) return;
    setBusyId(boiteId);
    setError(null);
    try {
      const updated = await updateBoiteFolder(boiteId, { folderId });
      setList((prev) =>
        prev
          ? {
              ...prev,
              boites: prev.boites.map((b) => (b.id === boiteId ? updated : b)),
            }
          : prev,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Impossible de lier le dossier',
      );
    } finally {
      setBusyId(null);
    }
  }

  async function onRelever(boiteId: string) {
    if (pending || busyId) return;
    setBusyId(boiteId);
    setError(null);
    try {
      const result = await releverBoite(boiteId);
      await refreshQuiet();
      const skipped = result.skippedDuplicates ?? 0;
      const existingId = result.skippedDuplicateDocumentId ?? null;
      if (result.imported === 0) {
        toast({
          message:
            skipped > 0
              ? skipped === 1
                ? '1 pièce déjà dans la bibliothèque (ignorée).'
                : `${skipped} pièces déjà dans la bibliothèque (ignorées).`
              : result.messages === 0
                ? 'Aucun nouveau message avec pièce jointe.'
                : 'Aucune pièce jointe utilisable dans les nouveaux messages.',
          ...(existingId
            ? {
                action: {
                  label: 'Voir l’existant',
                  onSelect: () => router.push(`/documents/${existingId}`),
                },
              }
            : {}),
        });
      } else {
        tapHaptic();
        const importedLabel =
          result.imported === 1
            ? '1 document importé'
            : `${result.imported} documents importés`;
        const skippedLabel =
          skipped === 0
            ? ''
            : skipped === 1
              ? ' · 1 déjà présent ignoré'
              : ` · ${skipped} déjà présents ignorés`;
        toast({
          message: `${importedLabel}${skippedLabel}.`,
          action: {
            label: 'Ouvrir',
            onSelect: () => router.push('/documents'),
          },
        });
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Relevé impossible';
      toast({ message: softenBoiteError(raw) });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className={pageMeasure.narrow}>
      <header className="mb-6">
        <h1 className="hidden text-2xl font-semibold text-[var(--text-primary)] md:block md:text-3xl">
          Boîte mail
        </h1>
        <p className="mt-2 max-w-xl text-sm text-[var(--text-secondary)]">
          Les PDF et images de vos mails deviennent des Documents. Ordo peut
          aussi préparer un brouillon Gmail avec des Documents en pièces jointes
          — vous envoyez depuis Gmail. Chaque adresse peut déposer dans un
          dossier, ou à la racine. Si « Envoyer » demande de reconnecter,
          reconnectez l’adresse pour autoriser les brouillons.
        </p>
      </header>

      {state === 'loading' ? <BoiteSkeleton /> : null}
      {state === 'error' ? (
        <p className="text-sm text-[var(--status-error)]" role="alert">
          {error}
        </p>
      ) : null}

      {state === 'ready' && list ? (
        <div className="space-y-6">
          {justConnected ? (
            <p className="text-sm text-[var(--status-success)]">
              Boîte connectée.
            </p>
          ) : null}
          {queryError ? (
            <p className="text-sm text-[var(--status-error)]" role="alert">
              {queryError}
            </p>
          ) : null}

          {!list.disponible ? (
            <p className="max-w-sm text-sm text-[var(--text-secondary)]">
              La connexion Gmail n’est pas activée sur ce serveur.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-stretch">
              {list.boites.map((boite) => {
                const busy = busyId === boite.id;
                return (
                  <section
                    key={boite.id}
                    className="flex flex-col rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] p-4"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--status-success-subtle)] text-[var(--action-primary)]"
                        aria-hidden
                      >
                        <Mail className="h-4 w-4" strokeWidth={1.75} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                            {boite.email}
                          </p>
                          <span className="inline-flex items-center rounded-full bg-[var(--status-success-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--status-success)]">
                            Connectée
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-[var(--text-tertiary)]">
                          {accountMeta(boite)}
                        </p>
                      </div>
                    </div>

                    <label className="mt-4 block">
                      <span className="mb-1.5 block text-xs font-medium text-[var(--text-tertiary)]">
                        Ranger dans
                      </span>
                      <select
                        value={boite.folderId ?? ''}
                        disabled={busy || pending}
                        onChange={(e) =>
                          void onFolderChange(
                            boite.id,
                            e.target.value ? e.target.value : null,
                          )
                        }
                        aria-label={`Dossier de dépôt pour ${boite.email}`}
                        className="w-full cursor-pointer appearance-none rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] py-2 pr-8 pl-3 text-sm text-[var(--text-secondary)] outline-none hover:bg-[var(--background-subtle)] focus-visible:border-[var(--action-primary)] disabled:opacity-60"
                      >
                        <option value="">Mes documents</option>
                        {folderOptions.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <button
                      type="button"
                      className={`${btnPrimary} mt-4`}
                      disabled={busy || pending}
                      onClick={() => void onRelever(boite.id)}
                    >
                      {busy ? 'Relevé…' : 'Relever les pièces jointes'}
                    </button>

                    {boite.recentMail.length > 0 ? (
                      <div className="-mx-4 mt-4 border-t border-[var(--border-default)]">
                        <div className="px-4">
                          {boite.recentMail.slice(0, 3).map((document) => (
                            <RecentRow key={document.id} document={document} />
                          ))}
                        </div>
                        {boite.mailDocumentCount > 3 ? (
                          <Link
                            href="/non-lus"
                            className="inline-block px-4 py-2 text-xs font-medium text-[var(--text-brand)] hover:underline"
                          >
                            Voir Non lus
                          </Link>
                        ) : null}
                      </div>
                    ) : null}

                    <div className="mt-auto border-t border-[var(--border-default)] pt-3">
                      <button
                        type="button"
                        disabled={busy || pending}
                        onClick={() => void onDisconnect(boite.id)}
                        className={linkQuiet}
                      >
                        Déconnecter
                      </button>
                    </div>
                  </section>
                );
              })}

              <button
                type="button"
                disabled={pending || Boolean(busyId)}
                onClick={() => void onConnect()}
                className="group flex min-h-[11.5rem] cursor-pointer flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed border-[var(--border-default)] bg-[var(--background-elevated)]/40 px-4 py-6 text-center transition-colors hover:border-[var(--action-primary)] hover:bg-[var(--status-success-subtle)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-dashed border-[var(--border-default)] text-[var(--icon-default)] transition-colors group-hover:border-[var(--action-primary)] group-hover:text-[var(--action-primary)]"
                  aria-hidden
                >
                  {list.boites.length === 0 ? (
                    <Mail className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Plus className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </span>
                <span className="text-sm font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]">
                  {pending
                    ? 'Ouverture…'
                    : list.boites.length === 0
                      ? 'Connecter Gmail'
                      : 'Ajouter une adresse'}
                </span>
                <span className="max-w-[12rem] text-xs text-[var(--text-tertiary)]">
                  Gmail en lecture seule
                </span>
              </button>
            </div>
          )}

          {error ? (
            <p className="text-sm text-[var(--status-error)]" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
