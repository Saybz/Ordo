'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Flag, FolderOpen, MessageCircle, TriangleAlert } from 'lucide-react';
import { OrdoMark } from '@/components/brand/ordo-mark';
import * as authApi from '@/lib/api/auth';
import { ApiError } from '@/lib/api/client';
import { useAuth } from '@/components/auth-provider';

const TOOLS = [
  {
    icon: TriangleAlert,
    title: 'Alertes',
    body: 'Ce qui compte apparaît en premier, avec le document et la page cités.',
  },
  {
    icon: FolderOpen,
    title: 'Bibliothèque',
    body: 'Vos papiers rangés en dossiers, recherchables, avec un résumé clair.',
  },
  {
    icon: MessageCircle,
    title: 'Demander à Ordo',
    body: 'Posez une question : la réponse s’appuie sur vos pages, pas sur le web.',
  },
  {
    icon: Flag,
    title: 'Démarches',
    body: 'Liez des documents à un objectif (mutuelle, location…) sans les déplacer.',
  },
] as const;

/**
 * Vitrine publique : explique Ordo et ouvre la démo en un clic.
 * Lien discret vers le login (PWA / session expirée).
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
    <main className="relative flex flex-1 flex-col overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_0%,color-mix(in_srgb,var(--action-primary)_14%,transparent),transparent_55%),radial-gradient(ellipse_at_90%_10%,color-mix(in_srgb,var(--action-primary)_8%,transparent),transparent_45%)]"
      />

      <div className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-6 py-16 md:py-24">
        <div className="mb-8 flex items-center gap-3">
          <OrdoMark size={48} />
          <p className="font-[family-name:var(--font-plus-jakarta)] text-4xl font-semibold tracking-tight text-[var(--text-primary)] md:text-5xl">
            Ordo
          </p>
        </div>

        <h1 className="max-w-2xl font-[family-name:var(--font-plus-jakarta)] text-2xl leading-snug font-semibold tracking-tight text-[var(--text-primary)] md:text-3xl">
          Votre assistant administratif personnel
        </h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--text-secondary)] md:text-lg">
          Rangez vos documents, voyez ce qui demande une attention, et agissez
          avec une citation claire du document et de la page.
        </p>

        <div className="mt-10">
          <button
            type="button"
            disabled={submitting}
            onClick={() => void enterDemo()}
            className="rounded-xl bg-[var(--action-primary)] px-6 py-3.5 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:opacity-60"
          >
            {submitting ? 'Ouverture…' : 'Essayer la démo'}
          </button>
          <p className="mt-3 text-xs text-[var(--text-tertiary)]">
            Espace réinitialisé chaque jour · pas d’import de fichiers
          </p>
          {error ? (
            <p className="mt-3 text-sm text-[var(--status-error)]" role="alert">
              {error}
            </p>
          ) : null}
        </div>

        <ul className="mt-14 grid gap-6 sm:grid-cols-2">
          {TOOLS.map(({ icon: Icon, title, body }) => (
            <li key={title} className="min-w-0">
              <div className="mb-2 flex items-center gap-2">
                <Icon
                  className="size-4 shrink-0 text-[var(--action-primary)]"
                  strokeWidth={2}
                  aria-hidden
                />
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  {title}
                </h2>
              </div>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                {body}
              </p>
            </li>
          ))}
        </ul>

        <p className="mt-14 text-sm text-[var(--text-secondary)]">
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

      <p className="relative mt-auto px-6 pb-6 pt-8 text-center text-[11px] leading-relaxed text-[var(--text-tertiary)] md:pb-8">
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
