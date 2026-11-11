'use client';

import { useCallback, useState } from 'react';
import type { DemarcheSummary } from '@ordo/shared-types';
import { useRefreshShellBadge } from '@/components/shell/app-shell';
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast-provider';
import {
  addDemarcheDocument,
  createDemarche,
  getDemarche,
  listDemarches,
} from '@/lib/api/demarches';
import { useWhen } from '@/lib/use-when';
import { OrdoLoader } from '@/components/ui/ordo-loader';

type Row = DemarcheSummary & { linked: boolean };

type AddToDemarchePickerProps = {
  open: boolean;
  documentId: string;
  documentTitle: string;
  onClose: () => void;
  /** Navigation vers la Démarche (bandeau). */
  onOpenDemarche: (demarcheId: string) => void;
  /** Après un ajout réussi (rafraîchir la fiche). */
  onChanged?: () => void;
};

const inputClass =
  'w-full rounded-xl border border-[var(--border-default)] bg-[var(--background-subtle)] px-4 py-2.5 text-sm outline-none focus:border-[var(--text-brand)]';

const btnPrimary =
  'cursor-pointer rounded-xl bg-[var(--action-primary)] px-4 py-2.5 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60';

const btnSecondary =
  'cursor-pointer rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]';

/**
 * Depuis la fiche : coche les Démarches en cours déjà liées, en ajoute d'autres,
 * ou crée une nouvelle Démarche et y pose le Document.
 */
export function AddToDemarchePicker({
  open,
  documentId,
  documentTitle,
  onClose,
  onOpenDemarche,
  onChanged,
}: AddToDemarchePickerProps) {
  const toast = useToast();
  const refreshShell = useRefreshShellBadge();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [newName, setNewName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const load = useCallback(async () => {
    setRows(null);
    setSelected(new Set());
    setNewName('');
    setError(null);
    try {
      const enCours = (await listDemarches()).filter(
        (d) => d.state === 'en_cours',
      );
      const details = await Promise.all(enCours.map((d) => getDemarche(d.id)));
      setRows(
        details.map((d) => ({
          id: d.id,
          name: d.name,
          dueOn: d.dueOn,
          nextAction: d.nextAction,
          state: d.state,
          updatedAt: d.updatedAt,
          documentCount: d.documentCount,
          linked: d.documents.some((doc) => doc.id === documentId),
        })),
      );
    } catch {
      setError('Impossible de charger les démarches.');
      setRows([]);
    }
  }, [documentId]);

  useWhen(open, load);

  function toggle(id: string, linked: boolean) {
    if (linked) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const canSubmit = selected.size > 0 || newName.trim().length > 0;

  async function submit() {
    if (!canSubmit) return;
    setPending(true);
    setError(null);
    try {
      const addedIds: string[] = [];
      for (const id of selected) {
        await addDemarcheDocument(id, documentId);
        addedIds.push(id);
      }
      const name = newName.trim();
      if (name) {
        const created = await createDemarche({ name });
        await addDemarcheDocument(created.id, documentId);
        addedIds.push(created.id);
      }
      refreshShell();
      onChanged?.();
      onClose();
      const first = addedIds[0];
      if (!first) return;
      if (addedIds.length === 1) {
        const label =
          rows?.find((r) => r.id === first)?.name ?? (name || 'la démarche');
        toast({
          message: `« ${documentTitle} » ajouté à ${label}`,
          action: {
            label: 'Ouvrir',
            onSelect: () => onOpenDemarche(first),
          },
        });
      } else {
        toast({
          message: `« ${documentTitle} » ajouté à ${addedIds.length} démarches`,
          action: {
            label: 'Voir',
            onSelect: () => onOpenDemarche(first),
          },
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ajout impossible');
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal open={open} title="Ajouter à une Démarche…" onClose={onClose}>
      <div className="space-y-4">
        <div className="max-h-56 overflow-auto">
          {error && rows === null ? (
            <p className="text-sm text-[var(--status-error)]" role="alert">
              {error}
            </p>
          ) : rows === null ? (
            <div className="flex justify-center py-4">
              <OrdoLoader size="sm" />
            </div>
          ) : rows.length === 0 ? (
            <p className="text-sm text-[var(--text-tertiary)]">
              Aucune démarche en cours. Créez-en une ci-dessous.
            </p>
          ) : (
            <ul className="flex flex-col gap-1">
              {rows.map((row) => {
                const checked = row.linked || selected.has(row.id);
                return (
                  <li key={row.id}>
                    <label
                      className={`flex min-h-10 cursor-pointer items-center gap-3 rounded-xl px-3 text-sm ${
                        row.linked
                          ? 'text-[var(--text-tertiary)]'
                          : 'text-[var(--text-primary)] hover:bg-[var(--background-subtle)]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={row.linked}
                        onChange={() => toggle(row.id, row.linked)}
                        className="h-4 w-4 accent-[var(--action-primary)]"
                      />
                      <span className="min-w-0 flex-1 truncate">
                        {row.name}
                      </span>
                      {row.linked ? (
                        <span className="shrink-0 text-xs">Déjà liée</span>
                      ) : null}
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <label className="block text-sm text-[var(--text-secondary)]">
          Nouvelle démarche
          <input
            className={`${inputClass} mt-1.5`}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nom de la démarche"
            maxLength={200}
            autoComplete="off"
          />
        </label>

        {error && rows !== null ? (
          <p className="text-sm text-[var(--status-error)]" role="alert">
            {error}
          </p>
        ) : null}

        <div className="flex justify-end gap-2 border-t border-[var(--border-default)] pt-4">
          <button type="button" className={btnSecondary} onClick={onClose}>
            Annuler
          </button>
          <button
            type="button"
            className={btnPrimary}
            disabled={!canSubmit || pending}
            onClick={() => void submit()}
          >
            {pending ? 'Ajout…' : 'Ajouter'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
