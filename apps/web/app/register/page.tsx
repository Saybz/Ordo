'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import { OrdoMark } from '@/components/brand/ordo-mark';
import { LoadingScreen } from '@/components/ui/ordo-loader';
import * as authApi from '@/lib/api/auth';
import { ApiError } from '@/lib/api/client';

function registerErrorMessage(err: unknown): string {
  if (!(err instanceof ApiError)) {
    return 'Impossible de créer le compte pour le moment.';
  }
  if (err.status === 403) {
    if (err.message.toLowerCase().includes('full')) {
      return 'Les inscriptions sont complètes pour le moment.';
    }
    return 'Code d’invitation invalide ou inscriptions fermées.';
  }
  if (err.status === 409) {
    return 'Cet email est déjà utilisé.';
  }
  if (err.status === 429) {
    return err.message;
  }
  return err.message || 'Impossible de créer le compte pour le moment.';
}

/** Création de compte perso par invitation — non liée depuis la vitrine. */
export default function RegisterPage() {
  const { setUser, loading, user } = useAuth();
  const router = useRouter();
  const [invite, setInvite] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return (
      <main className="flex flex-1 flex-col">
        <LoadingScreen />
      </main>
    );
  }

  if (user?.role === 'perso') {
    return null;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const next = await authApi.register({
        email,
        password,
        displayName,
        invite: invite.trim() || undefined,
      });
      setUser(next);
      router.replace('/');
    } catch (err) {
      setError(registerErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <div className="w-full max-w-md rounded-3xl border border-[var(--border-default)] bg-[var(--background-elevated)] p-8">
        <div className="mb-8 flex items-center gap-2">
          <OrdoMark size={36} />
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
            Ordo
          </h1>
        </div>

        <p className="mb-2 text-sm text-[var(--text-secondary)]">
          Créer un espace personnel
          {user?.role === 'demo' ? (
            <> · vous quittez la démo en créant un compte</>
          ) : null}
        </p>
        <p className="mb-6 text-xs leading-relaxed text-[var(--text-tertiary)]">
          Accès limité pour l’instant : l’inscription n’est possible qu’avec une
          clé d’invitation.
        </p>

        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => void onSubmit(e)}
        >
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="text-[var(--text-secondary)]">
              Code d’invitation
            </span>
            <input
              type="text"
              autoComplete="off"
              spellCheck={false}
              value={invite}
              onChange={(e) => setInvite(e.target.value)}
              placeholder="Fourni avec le lien d’invitation"
              className="rounded-xl border border-[var(--border-default)] bg-[var(--background-default)] px-3 py-2.5 text-[var(--text-primary)] outline-none focus:border-[var(--action-primary)]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="text-[var(--text-secondary)]">Prénom ou nom</span>
            <input
              required
              type="text"
              autoComplete="nickname"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={100}
              className="rounded-xl border border-[var(--border-default)] bg-[var(--background-default)] px-3 py-2.5 text-[var(--text-primary)] outline-none focus:border-[var(--action-primary)]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="text-[var(--text-secondary)]">Email</span>
            <input
              required
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-xl border border-[var(--border-default)] bg-[var(--background-default)] px-3 py-2.5 text-[var(--text-primary)] outline-none focus:border-[var(--action-primary)]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="text-[var(--text-secondary)]">Mot de passe</span>
            <div className="relative">
              <input
                required
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--background-default)] py-2.5 pr-11 pl-3 text-[var(--text-primary)] outline-none focus:border-[var(--action-primary)]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={
                  showPassword
                    ? 'Masquer le mot de passe'
                    : 'Afficher le mot de passe'
                }
                aria-pressed={showPassword}
                className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--icon-default)] hover:bg-[var(--background-subtle)] hover:text-[var(--text-primary)]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                ) : (
                  <Eye className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                )}
              </button>
            </div>
          </label>

          {error ? (
            <p className="text-sm text-[var(--status-error)]" role="alert">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 rounded-xl bg-[var(--action-primary)] px-4 py-3 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:opacity-60"
          >
            {submitting ? '…' : 'Créer mon compte'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
          Déjà un compte ?{' '}
          <Link
            href="/login-perso"
            className="font-medium text-[var(--text-brand)] hover:underline"
          >
            Se connecter
          </Link>
        </p>
      </div>
    </main>
  );
}
