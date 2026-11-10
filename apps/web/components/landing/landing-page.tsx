'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FolderOpen, MessageCircle, TriangleAlert } from 'lucide-react';
import { OrdoMark } from '@/components/brand/ordo-mark';
import * as authApi from '@/lib/api/auth';
import { ApiError } from '@/lib/api/client';
import { useAuth } from '@/components/auth-provider';

const FEATURES = [
  {
    icon: TriangleAlert,
    title: 'Alertes',
    body: 'Ce qui compte en premier, avec le document et la page cités.',
  },
  {
    icon: FolderOpen,
    title: 'Bibliothèque',
    body: 'Vos papiers rangés, recherchables, avec un résumé clair.',
  },
  {
    icon: MessageCircle,
    title: 'Demander à Ordo',
    body: 'Une réponse ancrée dans vos pages, pas sur le web.',
  },
] as const;

/**
 * Vitrine publique : marque, promesse, démo, aperçu produit.
 * Login discret en pied (PWA / session expirée).
 */
export function LandingPage() {
  const { setUser } = useAuth();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function enterDemo() {
    setError(null);
    setSubmitting(true);
    try {
      const user = await authApi.loginDemo();
      setUser(user);
      router.replace('/');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'La démo est indisponible pour le moment.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="relative flex flex-1 flex-col">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_0%,color-mix(in_srgb,var(--action-primary)_14%,transparent),transparent_55%),radial-gradient(ellipse_at_90%_10%,color-mix(in_srgb,var(--action-primary)_8%,transparent),transparent_45%)]"
      />

      <div className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 pt-14 pb-10 md:pt-20 md:pb-14">
        <div className="mb-8 flex items-center gap-3">
          <OrdoMark size={48} />
          <p className="font-[family-name:var(--font-plus-jakarta)] text-4xl font-semibold tracking-tight text-[var(--text-primary)] md:text-5xl">
            Ordo
          </p>
        </div>

        <h1 className="max-w-2xl font-[family-name:var(--font-plus-jakarta)] text-2xl leading-snug font-semibold tracking-tight text-[var(--text-primary)] md:text-3xl">
          Vos papiers rangés. Ce qui compte, en tête. Chaque réponse cite la
          page.
        </h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--text-secondary)] md:text-lg">
          Assistant administratif personnel : bibliothèque, alertes et questions
          ancrées dans vos documents.
        </p>

        <div className="mt-8">
          <button
            type="button"
            disabled={submitting}
            onClick={() => void enterDemo()}
            className="rounded-xl bg-[var(--action-primary)] px-6 py-3.5 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:opacity-60"
          >
            {submitting ? 'Ouverture…' : 'Essayer la démo'}
          </button>
          <p className="mt-3 text-xs text-[var(--text-tertiary)]">
            2 minutes · sans compte · réinitialisé chaque jour · pas d’import
          </p>
          {error ? (
            <p className="mt-3 text-sm text-[var(--status-error)]" role="alert">
              {error}
            </p>
          ) : null}
        </div>

        <div className="relative mt-10 overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] shadow-[0_12px_40px_-16px_rgba(60,50,40,0.28)]">
          <Image
            src="/landing/home-preview.jpg"
            alt="Aperçu d’Ordo : alertes à l’attention et documents récents"
            width={1024}
            height={698}
            priority
            className="h-auto w-full"
            sizes="(max-width: 768px) 100vw, 48rem"
          />
        </div>

        <ul className="mt-12 flex flex-col gap-5">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex min-w-0 gap-3">
              <Icon
                className="mt-0.5 size-4 shrink-0 text-[var(--action-primary)]"
                strokeWidth={2}
                aria-hidden
              />
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  {title}
                </h2>
                <p className="mt-0.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {body}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <p className="mt-12 text-sm text-[var(--text-secondary)]">
          Réalisé par{' '}
          <a
            href="https://shailashbhati.fr"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[var(--text-primary)] underline-offset-2 hover:text-[var(--text-brand)] hover:underline"
          >
            Shailash Bhati
          </a>
        </p>
      </div>

      <p className="relative mt-auto px-6 pb-6 pt-4 text-center text-[11px] leading-relaxed text-[var(--text-tertiary)] md:pb-8">
        Déjà un compte ?{' '}
        <Link
          href="/login-perso"
          className="underline-offset-2 hover:underline"
        >
          Se connecter
        </Link>
      </p>
    </main>
  );
}
