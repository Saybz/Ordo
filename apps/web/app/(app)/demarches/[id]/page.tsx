'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type {
  ComparisonProposal,
  DemarcheDetail,
  FolderSummary,
} from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { ComparisonProposalCard } from '@/components/comparisons/comparison-proposal-card';
import { AddDocumentsToDemarchePicker } from '@/components/demarches/add-documents-to-demarche-picker';
import {
  DeleteDemarcheDialog,
  DueOnDemarcheDialog,
  RenameDemarcheDialog,
} from '@/components/demarches/demarche-dialogs';
import { DocumentsTable } from '@/components/documents/documents-table';
import { FindingCard } from '@/components/findings/finding-card';
import {
  useRegisterPageRefresh,
  SyncAVerifierBadge,
  useRefreshShellBadge,
} from '@/components/shell/app-shell';
import { DemarcheDueDot } from '@/components/shell/demarche-due-dot';
import { RowMenu } from '@/components/ui/row-menu';
import { dismissAlerte } from '@/lib/api/alertes';
import { listComparisonProposals } from '@/lib/api/comparisons';
import {
  deleteDemarche,
  getDemarche,
  removeDemarcheDocument,
  updateDemarche,
} from '@/lib/api/demarches';
import { listFolders } from '@/lib/api/folders';
import {
  demarcheDueDotLabel,
  demarcheDuePageLabel,
  demarcheDueUrgency,
} from '@/lib/demarche-due';
import { documentLocationLabel } from '@/lib/folders-tree';
import { useWhen } from '@/lib/use-when';
import { DemarcheDetailSkeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast-provider';
import { warnHaptic } from '@/lib/haptic';

const menuIconClass = 'h-4 w-4 shrink-0';

const btnSecondary =
  'inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] disabled:cursor-not-allowed disabled:opacity-60';

export default function DemarchePage() {
  const { user } = useAuth();
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [detail, setDetail] = useState<DemarcheDetail | null>(null);
  const [folders, setFolders] = useState<FolderSummary[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setState('loading');
    try {
      const [d, f] = await Promise.all([getDemarche(id), listFolders()]);
      setDetail(d);
      setFolders(f);
      setState('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
      setState('error');
    }
  }, [id]);

  const refreshQuiet = useCallback(async () => {
    try {
      const [d, f] = await Promise.all([getDemarche(id), listFolders()]);
      setDetail(d);
      setFolders(f);
    } catch {
      // garde l'état affiché
    }
  }, [id]);

  useWhen(Boolean(user) && Boolean(id), load);

  useRegisterPageRefresh(() => {
    void refreshQuiet();
  });
  return (
    <>
      {state === 'loading' ? (
        <DemarcheDetailSkeleton />
      ) : state === 'error' || !detail ? (
        <p className="text-[var(--status-error)]" role="alert">
          {error ?? 'Démarche introuvable.'}{' '}
          <button
            type="button"
            className="underline"
            onClick={() => void load()}
          >
            Réessayer
          </button>
        </p>
      ) : (
        <DemarcheBody
          detail={detail}
          folders={folders}
          onDetailChange={setDetail}
        />
      )}
    </>
  );
}

/** Sous `AppShell` pour rafraîchir la section Démarches après une action. */
function DemarcheBody({
  detail,
  folders,
  onDetailChange,
}: {
  detail: DemarcheDetail;
  folders: FolderSummary[];
  onDetailChange: (detail: DemarcheDetail) => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const refreshShell = useRefreshShellBadge();
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingState, setPendingState] = useState(false);
  const [dialog, setDialog] = useState<'rename' | 'dueOn' | 'delete' | null>(
    null,
  );
  const [addDocsOpen, setAddDocsOpen] = useState(false);
  const [compareProposals, setCompareProposals] = useState<
    ComparisonProposal[]
  >([]);

  const loadCompareProposals = useCallback(async () => {
    try {
      const { proposals } = await listComparisonProposals({
        demarcheId: detail.id,
      });
      setCompareProposals(proposals);
    } catch {
      setCompareProposals([]);
    }
  }, [detail.id]);

  useWhen(Boolean(detail.id), loadCompareProposals);

  async function onDismiss(alerteId: string) {
    try {
      await dismissAlerte(alerteId);
      onDetailChange({
        ...detail,
        alertes: detail.alertes.filter((a) => a.id !== alerteId),
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Dismiss impossible');
      throw err;
    }
  }

  async function toggleState() {
    setPendingState(true);
    setActionError(null);
    try {
      const next = detail.state === 'en_cours' ? 'terminee' : 'en_cours';
      const updated = await updateDemarche(detail.id, { state: next });
      onDetailChange({ ...detail, ...updated });
      refreshShell();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setPendingState(false);
    }
  }

  async function removeDocument(documentId: string) {
    setActionError(null);
    try {
      onDetailChange(await removeDemarcheDocument(detail.id, documentId));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Erreur');
    }
  }

  const urgency = demarcheDueUrgency(detail.dueOn);
  const dotLabel = demarcheDueDotLabel(detail.dueOn);
  const pageLabel = demarcheDuePageLabel(detail.dueOn);
  const titles = Object.fromEntries(
    detail.documents.map((d) => [d.id, d.title]),
  );

  return (
    <>
      <SyncAVerifierBadge count={detail.alertes.length} />

      <div className="mb-2">
        <Link
          href="/demarches"
          className="text-sm text-[var(--text-brand)] hover:underline"
        >
          ← Démarches
        </Link>
      </div>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-2xl font-semibold md:text-3xl text-[var(--text-primary)]">
              {detail.name}
            </h1>
            {urgency && dotLabel ? (
              <DemarcheDueDot
                urgency={urgency}
                label={dotLabel}
                announce={false}
              />
            ) : null}
          </div>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {pageLabel ? `Date limite ${pageLabel}` : 'Sans date limite'}
            {detail.state === 'terminee' ? ' · Terminée' : null}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={btnSecondary}
            disabled={pendingState}
            onClick={() => void toggleState()}
          >
            {detail.state === 'en_cours' ? (
              <>
                <CheckCircle2
                  className="h-4 w-4"
                  strokeWidth={1.75}
                  aria-hidden
                />
                Terminer
              </>
            ) : (
              <>
                <RotateCcw className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                Rouvrir
              </>
            )}
          </button>
          <RowMenu
            label={`Actions pour ${detail.name}`}
            trigger={{
              content: (
                <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
              ),
              className: `${btnSecondary} h-10 w-10 justify-center px-0`,
            }}
            items={[
              {
                label: 'Renommer',
                icon: <Pencil className={menuIconClass} aria-hidden />,
                onSelect: () => setDialog('rename'),
              },
              {
                label: 'Date limite…',
                icon: <Calendar className={menuIconClass} aria-hidden />,
                onSelect: () => setDialog('dueOn'),
              },
              {
                label: 'Supprimer',
                icon: <Trash2 className={menuIconClass} aria-hidden />,
                onSelect: () => setDialog('delete'),
                tone: 'danger',
              },
            ]}
          />
        </div>
      </div>

      {actionError ? (
        <p className="mb-4 text-sm text-[var(--status-error)]" role="alert">
          {actionError}
        </p>
      ) : null}

      {detail.alertes.length > 0 ? (
        <section className="mb-8">
          <h2 className="mb-3 text-sm font-medium tracking-wide text-[var(--text-tertiary)] uppercase">
            À votre attention
          </h2>
          <ul className="ordo-list-stagger flex max-w-2xl flex-col gap-3">
            {detail.alertes.map((alerte) => (
              <li key={alerte.id}>
                <FindingCard
                  alerte={alerte}
                  documentTitle={titles[alerte.documentId]}
                  onDismiss={onDismiss}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {compareProposals.length > 0 ? (
        <section className="mb-8 max-w-2xl">
          <h2 className="mb-3 text-sm font-medium tracking-wide text-[var(--text-tertiary)] uppercase">
            À comparer
          </h2>
          <ul className="ordo-list-stagger flex flex-col gap-3">
            {compareProposals.map((proposal) => (
              <li key={`${proposal.documentA.id}:${proposal.documentB.id}`}>
                <ComparisonProposalCard
                  proposal={proposal}
                  onDismissed={() => {
                    setCompareProposals((prev) =>
                      prev.filter(
                        (p) =>
                          !(
                            p.documentA.id === proposal.documentA.id &&
                            p.documentB.id === proposal.documentB.id
                          ),
                      ),
                    );
                  }}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-medium tracking-wide text-[var(--text-tertiary)] uppercase">
            Documents
          </h2>
          <button
            type="button"
            className={btnSecondary}
            onClick={() => setAddDocsOpen(true)}
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden />
            Ajouter des documents
          </button>
        </div>
        <DocumentsTable
          documents={detail.documents}
          emptyMessage="Aucun document dans cette démarche."
          documentSubtitle={(doc) =>
            documentLocationLabel(folders, doc.folderId)
          }
          onRenamed={async () => {
            onDetailChange(await getDemarche(detail.id));
          }}
          renderDocumentActions={(doc, { startRename, ellipsis }) => (
            <RowMenu
              label={`Actions pour ${doc.title}`}
              ellipsis={ellipsis}
              items={[
                {
                  label: 'Renommer',
                  icon: <Pencil className={menuIconClass} aria-hidden />,
                  onSelect: startRename,
                },
                {
                  label: 'Retirer de la démarche',
                  icon: <Trash2 className={menuIconClass} aria-hidden />,
                  onSelect: () => void removeDocument(doc.id),
                  tone: 'danger',
                },
              ]}
            />
          )}
        />
      </section>

      <AddDocumentsToDemarchePicker
        open={addDocsOpen}
        demarcheId={detail.id}
        demarcheName={detail.name}
        linkedIds={new Set(detail.documents.map((d) => d.id))}
        onClose={() => setAddDocsOpen(false)}
        onAdded={async () => {
          onDetailChange(await getDemarche(detail.id));
        }}
      />

      <RenameDemarcheDialog
        open={dialog === 'rename'}
        name={detail.name}
        onClose={() => setDialog(null)}
        onConfirm={async (name) => {
          const updated = await updateDemarche(detail.id, { name });
          onDetailChange({ ...detail, ...updated });
          refreshShell();
        }}
      />
      <DueOnDemarcheDialog
        open={dialog === 'dueOn'}
        dueOn={detail.dueOn}
        onClose={() => setDialog(null)}
        onConfirm={async (dueOn) => {
          const updated = await updateDemarche(detail.id, { dueOn });
          onDetailChange({ ...detail, ...updated });
          refreshShell();
        }}
      />
      <DeleteDemarcheDialog
        open={dialog === 'delete'}
        name={detail.name}
        onClose={() => setDialog(null)}
        onConfirm={async () => {
          const name = detail.name;
          await deleteDemarche(detail.id);
          warnHaptic();
          toast({ message: `Démarche « ${name} » supprimée` });
          refreshShell();
          router.push('/demarches');
        }}
      />
    </>
  );
}
