'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import type { DocumentSummary } from '@ordo/shared-types';
import {
  BOITE_BROUILLON_MAX_BYTES,
  BOITE_BROUILLON_MAX_DOCS,
} from '@ordo/shared-types';
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast-provider';
import { useAuth } from '@/components/auth-provider';
import {
  autoriserGmail,
  creerBrouillonBoite,
  listBoites,
} from '@/lib/api/boites';
import { tapHaptic, warnHaptic } from '@/lib/haptic';

const btnPrimary =
  'rounded-xl bg-[var(--action-primary)] px-4 py-2.5 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:opacity-60';
const btnSecondary =
  'rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]';

type SendMailDialogProps = {
  docs: DocumentSummary[];
  onClose: () => void;
  /** Après brouillon OK (ex. quitter la sélection). */
  onDone?: () => void;
};

/**
 * Crée un brouillon Gmail depuis une Boîte connectée.
 * Ordo n’envoie pas — toast + lien « Ouvrir dans Gmail ».
 */
export function SendMailDialog({ docs, onClose, onDone }: SendMailDialogProps) {
  const toast = useToast();
  const { user } = useAuth();
  const [loadingBoites, setLoadingBoites] = useState(true);
  const [boites, setBoites] = useState<
    { id: string; email: string }[]
  >([]);
  const [disponible, setDisponible] = useState(false);
  const [boiteId, setBoiteId] = useState('');
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState(() => defaultSubject(docs));
  const [body, setBody] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toRef = useRef<HTMLInputElement>(null);

  const totalBytes = useMemo(
    () => docs.reduce((sum, d) => sum + (d.sizeBytes ?? 0), 0),
    [docs],
  );
  const overDocLimit = docs.length > BOITE_BROUILLON_MAX_DOCS;
  const overSizeLimit = totalBytes > BOITE_BROUILLON_MAX_BYTES;
  const demo = user?.role === 'demo';

  useEffect(() => {
    let cancelled = false;
    if (demo) {
      setLoadingBoites(false);
      setDisponible(false);
      return;
    }
    void listBoites()
      .then((list) => {
        if (cancelled) return;
        setDisponible(list.disponible);
        const rows = list.boites.map((b) => ({ id: b.id, email: b.email }));
        setBoites(rows);
        setBoiteId(rows[0]?.id ?? '');
      })
      .catch(() => {
        if (!cancelled) {
          setDisponible(false);
          setBoites([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingBoites(false);
      });
    return () => {
      cancelled = true;
    };
  }, [demo]);

  /** Après chargement Boîtes : focus « À » (Espace utilisable tout de suite). */
  useEffect(() => {
    if (loadingBoites || demo || boites.length === 0) return;
    const id = window.requestAnimationFrame(() => {
      toRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(id);
  }, [loadingBoites, demo, boites.length]);

  async function onSubmit() {
    if (!boiteId || pending || overDocLimit || overSizeLimit) return;
    setPending(true);
    setError(null);
    try {
      const result = await creerBrouillonBoite(boiteId, {
        documentIds: docs.map((d) => d.id),
        to: to.trim(),
        subject: subject.trim() || undefined,
        body: body.trim() || undefined,
      });
      tapHaptic();
      onClose();
      onDone?.();
      toast({
        message: 'Brouillon créé dans Gmail',
        action: {
          label: 'Ouvrir dans Gmail',
          onSelect: () => {
            window.open(result.openUrl, '_blank', 'noopener,noreferrer');
          },
        },
      });
    } catch (err) {
      warnHaptic();
      const message =
        err instanceof Error ? err.message : 'Brouillon impossible.';
      setError(message);
      if (/reconnect/i.test(message) || /Autorisation Gmail/i.test(message)) {
        toast({
          message,
          action: {
            label: 'Reconnecter',
            onSelect: () => {
              void autoriserGmail()
                .then((a) => {
                  window.location.href = a.url;
                })
                .catch(() => {
                  window.location.href = '/boite';
                });
            },
          },
        });
      }
    } finally {
      setPending(false);
    }
  }

  const canSubmit =
    !pending &&
    !loadingBoites &&
    !demo &&
    disponible &&
    boiteId &&
    to.trim().length > 0 &&
    docs.length > 0 &&
    !overDocLimit &&
    !overSizeLimit;

  return (
    <Modal
      open
      title="Envoyer par mail"
      onClose={onClose}
      initialFocusRef={toRef}
      footer={
        <>
          <button
            type="button"
            className={btnSecondary}
            onClick={onClose}
            disabled={pending}
          >
            Annuler
          </button>
          <button
            type="button"
            className={btnPrimary}
            disabled={!canSubmit}
            onClick={() => void onSubmit()}
          >
            {pending ? 'Création…' : 'Créer le brouillon'}
          </button>
        </>
      }
    >
      <div className="space-y-4 text-sm">
        <p className="text-[var(--text-secondary)]">
          Ordo prépare un brouillon dans ta Gmail. Tu relis et tu envoies là-bas —
          rien ne part depuis Ordo.
        </p>

        {demo ? (
          <p className="text-[var(--status-error)]" role="alert">
            Le compte démo n’utilise pas la Boîte mail.
          </p>
        ) : loadingBoites ? (
          <p className="text-[var(--text-tertiary)]">Chargement…</p>
        ) : !disponible ? (
          <p className="text-[var(--text-secondary)]">
            Gmail n’est pas configuré sur ce serveur.
          </p>
        ) : boites.length === 0 ? (
          <p className="text-[var(--text-secondary)]">
            Aucune Boîte connectée.{' '}
            <Link
              href="/boite"
              className="font-medium text-[var(--text-brand)] hover:underline"
              onClick={onClose}
            >
              Connecter Gmail
            </Link>
          </p>
        ) : (
          <>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[var(--text-tertiary)]">
                De
              </span>
              {boites.length === 1 ? (
                <p className="rounded-xl border border-[var(--border-default)] bg-[var(--background-subtle)] px-3 py-2.5 text-[var(--text-primary)]">
                  {boites[0]!.email}
                </p>
              ) : (
                <select
                  value={boiteId}
                  onChange={(e) => setBoiteId(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 py-2.5 text-[var(--text-primary)] outline-none focus:border-[var(--action-primary)]"
                >
                  {boites.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.email}
                    </option>
                  ))}
                </select>
              )}
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[var(--text-tertiary)]">
                À
              </span>
              <input
                ref={toRef}
                type="text"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                placeholder="destinataire@exemple.com"
                autoComplete="email"
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 py-2.5 text-[var(--text-primary)] outline-none placeholder:text-[var(--text-tertiary)] focus:border-[var(--action-primary)]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[var(--text-tertiary)]">
                Objet
              </span>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 py-2.5 text-[var(--text-primary)] outline-none focus:border-[var(--action-primary)]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[var(--text-tertiary)]">
                Message
              </span>
              <textarea
                value={body}
                onChange={(e) => {
                  const el = e.currentTarget;
                  setBody(el.value);
                  el.style.height = 'auto';
                  el.style.height = `${Math.min(el.scrollHeight, 320)}px`;
                }}
                rows={4}
                placeholder="Optionnel"
                draggable={false}
                className="min-h-[6rem] w-full resize-none rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 py-2.5 text-[var(--text-primary)] outline-none placeholder:text-[var(--text-tertiary)] focus:border-[var(--action-primary)]"
                onPointerDown={(e) => e.stopPropagation()}
                onDragStart={(e) => e.preventDefault()}
              />
            </label>
          </>
        )}

        <div>
          <p className="mb-1.5 text-xs font-medium text-[var(--text-tertiary)]">
            Pièces jointes ({docs.length})
          </p>
          <ul className="max-h-28 space-y-1 overflow-auto rounded-xl border border-[var(--border-default)] bg-[var(--background-subtle)] px-3 py-2 text-[var(--text-secondary)]">
            {docs.map((d) => (
              <li key={d.id} className="truncate">
                {d.title}
              </li>
            ))}
          </ul>
          {overDocLimit ? (
            <p className="mt-1.5 text-[var(--status-error)]" role="alert">
              Au plus {BOITE_BROUILLON_MAX_DOCS} documents.
            </p>
          ) : null}
          {overSizeLimit ? (
            <p className="mt-1.5 text-[var(--status-error)]" role="alert">
              Total supérieur à 20 Mo.
            </p>
          ) : null}
        </div>

        {error ? (
          <p className="text-[var(--status-error)]" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}

function defaultSubject(docs: DocumentSummary[]): string {
  if (docs.length === 1) return docs[0]?.title ?? '';
  if (docs.length > 1) return `${docs.length} documents`;
  return '';
}
