'use client';

import { useCallback, useMemo, useState } from 'react';
import { FolderPen, Search } from 'lucide-react';
import type { DocumentARanger, FolderSummary } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { DocumentLocationDialog } from '@/components/documents/document-row-actions';
import { DocumentsTable } from '@/components/documents/documents-table';
import { useRegisterPageRefresh } from '@/components/shell/app-shell';
import { useToast } from '@/components/ui/toast-provider';
import { listARanger, rangerDocument } from '@/lib/api/documents';
import { listFolders } from '@/lib/api/folders';
import { proposalPathLabel } from '@/lib/propose-rangement-result';
import { usePollWhile } from '@/lib/use-poll-while';
import { useWhen } from '@/lib/use-when';
import { pageMeasure } from '@/lib/page-measure';
import { DocumentsTableSkeleton } from '@/components/ui/skeleton';

function proposalLabel(document: DocumentARanger): string {
  return proposalPathLabel(
    document.rangement.path,
    document.rangement.nouveau,
  );
}

export default function ARangerPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [docs, setDocs] = useState<DocumentARanger[]>([]);
  const [folders, setFolders] = useState<FolderSummary[]>([]);
  const [query, setQuery] = useState('');
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busyAll, setBusyAll] = useState(false);
  const [choosing, setChoosing] = useState<DocumentARanger | null>(null);

  const load = useCallback(async () => {
    setState('loading');
    try {
      const [aRanger, allFolders] = await Promise.all([
        listARanger(),
        listFolders(),
      ]);
      setDocs(aRanger);
      setFolders(allFolders);
      setState('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
      setState('error');
    }
  }, []);

  const refreshQuiet = useCallback(async () => {
    try {
      const [aRanger, allFolders] = await Promise.all([
        listARanger(),
        listFolders(),
      ]);
      setDocs(aRanger);
      setFolders(allFolders);
    } catch {
      // garde l'état affiché
    }
  }, []);

  useWhen(Boolean(user), load);
  usePollWhile(
    docs.some((document) => document.readingStatus === 'en_analyse'),
    refreshQuiet,
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return docs;
    return docs.filter((document) => {
      const place = proposalLabel(document).toLowerCase();
      return (
        document.title.toLowerCase().includes(q) ||
        document.originalFilename.toLowerCase().includes(q) ||
        place.includes(q)
      );
    });
  }, [docs, query]);

  const accepting = busyAll || busyId != null;

  async function onAccept(doc: DocumentARanger) {
    if (accepting) return;
    setBusyId(doc.id);
    try {
      await rangerDocument(doc.id);
      toast({
        message: `Rangé dans ${proposalLabel(doc)}`,
      });
      setDocs((prev) => prev.filter((d) => d.id !== doc.id));
    } catch (err) {
      toast({
        message:
          err instanceof Error ? err.message : 'Rangement impossible',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function onAcceptAll() {
    if (accepting || filtered.length === 0) return;
    setBusyAll(true);
    const queue = [...filtered];
    let okCount = 0;
    for (const doc of queue) {
      setBusyId(doc.id);
      try {
        await rangerDocument(doc.id);
        okCount += 1;
        setDocs((prev) => prev.filter((d) => d.id !== doc.id));
      } catch {
        // ligne suivante
      }
    }
    setBusyId(null);
    setBusyAll(false);
    if (okCount > 0) {
      toast({
        message:
          okCount === 1
            ? '1 document rangé'
            : `${okCount} documents rangés`,
      });
    }
  }

  async function onChooseOther(doc: DocumentARanger) {
    if (accepting) return;
    try {
      setFolders(await listFolders());
      setChoosing(doc);
    } catch (err) {
      toast({
        message:
          err instanceof Error
            ? err.message
            : 'Impossible de lister les dossiers',
      });
    }
  }

  useRegisterPageRefresh(() => {
    void refreshQuiet();
  });

  return (
    <div className={pageMeasure.library}>

      <div className="mb-2 flex flex-wrap items-end justify-between gap-3 lg:mb-2">
        <h1 className="hidden text-2xl font-semibold text-[var(--text-primary)] md:block md:text-3xl">
          À ranger
        </h1>
        {docs.length > 0 ? (
          <button
            type="button"
            disabled={accepting || filtered.length === 0}
            onClick={() => void onAcceptAll()}
            className="inline-flex h-10 cursor-pointer items-center justify-center rounded-xl bg-[var(--action-primary)] px-4 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busyAll
              ? 'Rangement…'
              : filtered.length <= 1
                ? 'Tout ranger'
                : `Tout ranger · ${filtered.length}`}
          </button>
        ) : null}
      </div>
      <p className="mb-6 text-sm text-[var(--text-secondary)]">
        Documents à la racine pour lesquels Ordo propose un dossier. Rien
        n&apos;est déplacé tant que vous n&apos;avez pas accepté.
      </p>

      <div className="mb-6 flex flex-wrap gap-3">
        <label className="flex min-w-[240px] flex-1 items-center gap-2 rounded-full border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm">
          <Search
            aria-hidden
            className="h-4 w-4 shrink-0 text-[var(--icon-default)]"
            strokeWidth={1.75}
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher dans À ranger…"
            className="w-full bg-transparent outline-none focus:outline-none"
          />
        </label>
      </div>

      {state === 'loading' ? (
        <DocumentsTableSkeleton />
      ) : state === 'error' ? (
        <p className="text-[var(--status-error)]" role="alert">
          {error}{' '}
          <button
            type="button"
            className="cursor-pointer underline"
            onClick={() => void load()}
          >
            Réessayer
          </button>
        </p>
      ) : (
        <DocumentsTable
          documents={filtered}
          actionsWide
          subtitleOnMobile
          documentSubtitle={(document) => {
            const item = document as DocumentARanger;
            const place = proposalLabel(item);
            return (
              <div className="flex min-w-0 items-center gap-1.5">
                <span
                  className="min-w-0 truncate text-sm font-medium text-[var(--text-secondary)]"
                  title={place}
                >
                  {place}
                </span>
                <button
                  type="button"
                  disabled={accepting}
                  aria-label={`Choisir un autre dossier pour ${item.title}`}
                  title="Choisir un autre dossier"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    void onChooseOther(item);
                  }}
                  onPointerDown={(e) => e.stopPropagation()}
                  className="pointer-events-auto inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--icon-default)] hover:bg-[var(--background-subtle)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <FolderPen
                    className="h-3.5 w-3.5"
                    strokeWidth={1.75}
                    aria-hidden
                  />
                </button>
              </div>
            );
          }}
          emptyMessage={
            docs.length === 0
              ? 'Rien à ranger.'
              : 'Aucun résultat pour cette recherche.'
          }
          renderDocumentActions={(doc) => {
            const item = doc as DocumentARanger;
            return (
              <button
                type="button"
                disabled={accepting}
                onClick={() => void onAccept(item)}
                className="inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-xl bg-[var(--action-primary)] px-3 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busyId === item.id ? '…' : 'Ranger'}
              </button>
            );
          }}
        />
      )}

      {choosing ? (
        <DocumentLocationDialog
          mode="move"
          doc={choosing}
          folders={folders}
          markCurrent={false}
          submitLabel="Ranger ici"
          pendingLabel="Rangement…"
          hint="Parcourez les dossiers, puis rangez ici. La proposition Ordo est écartée."
          onClose={() => setChoosing(null)}
          onDone={async () => {
            const id = choosing.id;
            setChoosing(null);
            setDocs((prev) => prev.filter((d) => d.id !== id));
            await refreshQuiet();
          }}
        />
      ) : null}
    </div>
  );
}
