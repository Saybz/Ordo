'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useState } from 'react';
import { Mail } from 'lucide-react';
import type { BoiteStatus } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { AppShell } from '@/components/shell/app-shell';
import { useToast } from '@/components/ui/toast-provider';
import {
  autoriserGmail,
  deconnecterBoite,
  getBoite,
  releverBoite,
} from '@/lib/api/boites';
import { tapHaptic } from '@/lib/haptic';
import { useWhen } from '@/lib/use-when';
import { PageLoader } from '@/components/ui/ordo-loader';

const btnPrimary =
  'inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-[var(--action-primary)] px-4 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60';

const btnSecondary =
  'inline-flex h-10 cursor-pointer items-center rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] disabled:cursor-not-allowed disabled:opacity-60';

const erreurs: Record<string, string> = {
  refus: 'La connexion a été annulée.',
  echange: "Ordo n'a pas pu terminer la connexion.",
  etat: 'La connexion a expiré. Recommencez.',
};

export default function BoitePage() {
  return (
    <Suspense>
      <BoiteContent />
    </Suspense>
  );
}

function BoiteContent() {
  const { user } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const params = useSearchParams();
  const [status, setStatus] = useState<BoiteStatus | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [releving, setReleving] = useState(false);
  const queryError = erreurs[params.get('erreur') ?? ''] ?? null;
  const justConnected = params.get('connectee') === '1';

  const load = useCallback(async () => {
    setState('loading');
    try {
      setStatus(await getBoite());
      setState('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
      setState('error');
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

  async function onDisconnect() {
    if (pending || releving) return;
    setPending(true);
    setError(null);
    try {
      await deconnecterBoite();
      setStatus({ disponible: true, email: null });
      router.replace('/boite');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Déconnexion impossible');
    } finally {
      setPending(false);
    }
  }

  async function onRelever() {
    if (pending || releving) return;
    setReleving(true);
    setError(null);
    try {
      const result = await releverBoite();
      if (result.imported === 0) {
        toast({
          message:
            result.messages === 0
              ? 'Aucun nouveau message avec pièce jointe.'
              : 'Aucune pièce jointe utilisable dans les nouveaux messages.',
        });
      } else {
        tapHaptic();
        toast({
          message:
            result.imported === 1
              ? '1 document importé dans Mes documents.'
              : `${result.imported} documents importés dans Mes documents.`,
          action: {
            label: 'Ouvrir',
            onSelect: () => router.push('/documents'),
          },
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Relevé impossible');
    } finally {
      setReleving(false);
    }
  }

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-xl">
        <h1 className="hidden text-2xl font-semibold text-[var(--text-primary)] md:block md:text-3xl">
          Boîte mail
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Ordo pourra lire les pièces jointes d’une boîte Gmail. Il n’envoie
          rien et ne modifie pas la boîte.
        </p>
        {state === 'loading' ? <PageLoader /> : null}
        {state === 'error' ? (
          <p className="mt-6 text-sm text-[var(--status-error)]" role="alert">
            {error}
          </p>
        ) : null}
        {state === 'ready' && status ? (
          <div className="mt-6 rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] p-4">
            {justConnected && status.email ? (
              <p className="mb-3 text-sm text-[var(--text-secondary)]">
                Boîte connectée.
              </p>
            ) : null}
            {queryError ? (
              <p
                className="mb-3 text-sm text-[var(--status-error)]"
                role="alert"
              >
                {queryError}
              </p>
            ) : null}
            {!status.disponible ? (
              <p className="text-sm text-[var(--text-secondary)]">
                La connexion Gmail n’est pas activée sur ce serveur.
              </p>
            ) : status.email ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="flex min-w-0 items-center gap-2 text-sm text-[var(--text-primary)]">
                    <Mail
                      className="h-4 w-4 shrink-0"
                      strokeWidth={1.75}
                      aria-hidden
                    />
                    <span className="truncate">{status.email}</span>
                  </p>
                  <button
                    type="button"
                    className={btnSecondary}
                    disabled={pending || releving}
                    onClick={() => void onDisconnect()}
                  >
                    Déconnecter
                  </button>
                </div>
                <p className="text-sm text-[var(--text-secondary)]">
                  Ordo lit la boîte sans y écrire. Les PDF et images deviennent
                  des Documents à la racine.
                </p>
                <button
                  type="button"
                  className={btnPrimary}
                  disabled={pending || releving}
                  onClick={() => void onRelever()}
                >
                  {releving ? 'Relevé…' : 'Relever les pièces jointes'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                className={btnPrimary}
                disabled={pending}
                onClick={() => void onConnect()}
              >
                <Mail className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                {pending ? 'Ouverture…' : 'Connecter Gmail'}
              </button>
            )}
            {error ? (
              <p
                className="mt-3 text-sm text-[var(--status-error)]"
                role="alert"
              >
                {error}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
