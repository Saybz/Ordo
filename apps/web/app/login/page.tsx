'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import { OrdoMark } from '@/components/brand/ordo-mark';
import { LoadingScreen } from '@/components/ui/ordo-loader';
import * as authApi from '@/lib/api/auth';
import { ApiError } from '@/lib/api/client';

type Mode = 'login' | 'register';

export default function LoginPage() {
  const { setUser, loading, user } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return (
      <main className="flex flex-1 flex-col">
        <LoadingScreen />
      </main>
    );
  }

  if (user) {
    return null;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const next =
        mode === 'login'
          ? await authApi.login({ email, password })
          : await authApi.register({ email, password, displayName });
      setUser(next);
      router.replace('/');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Impossible de se connecter pour le moment.',
      );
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

        <p className="mb-6 text-sm text-[var(--text-secondary)]">
          {mode === 'login'
            ? 'Connectez-vous pour accéder à votre bibliothèque.'
            : 'Créez un compte pour ranger vos documents.'}
        </p>

        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => void onSubmit(e)}
        >
          {mode === 'register' ? (
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="text-[var(--text-secondary)]">Nom affiché</span>
              <input
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="rounded-xl border border-[var(--border-default)] bg-[var(--background-default)] px-3 py-2.5 text-[var(--text-primary)] outline-none focus:border-[var(--action-primary)]"
              />
            </label>
          ) : null}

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
                autoComplete={
                  mode === 'login' ? 'current-password' : 'new-password'
                }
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
            {submitting
              ? '…'
              : mode === 'login'
                ? 'Se connecter'
                : "S'inscrire"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
          {mode === 'login' ? (
            <>
              Pas encore de compte ?{' '}
              <button
                type="button"
                className="text-[var(--text-brand)]"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
              >
                S&apos;inscrire
              </button>
            </>
          ) : (
            <>
              Déjà inscrit ?{' '}
              <button
                type="button"
                className="text-[var(--text-brand)]"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
              >
                Se connecter
              </button>
            </>
          )}
        </p>
      </div>
    </main>
  );
}
