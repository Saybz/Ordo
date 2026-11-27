'use client';

import {
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { File as FileIcon, Folder } from 'lucide-react';
import type { DocumentSummary, FolderSummary } from '@ordo/shared-types';
import { DocumentGridThumb } from '@/components/documents/document-grid-thumb';
import {
  LibraryDropHereHint,
  useLibraryDocumentDrag,
  useLibraryDnd,
  useLibraryFolderItem,
  type LibraryItemDragBind,
} from '@/components/documents/library-dnd';
import { ARangerBadge } from '@/components/ui/a-ranger-badge';
import { EmptyState } from '@/components/ui/empty-state';
import { InlineRename } from '@/components/ui/inline-rename';
import { MailBadge } from '@/components/ui/mail-badge';
import { NouveauBadge } from '@/components/ui/nouveau-badge';
import { StatusBadge } from '@/components/ui/status-badge';
import { updateDocument } from '@/lib/api/documents';
import { updateFolder } from '@/lib/api/folders';
import { tapHaptic } from '@/lib/haptic';
import type { LibraryLayout } from '@/lib/library-layout';
import { returnPathFor, withReturnTo } from '@/lib/nav-return';

function dragSurfaceClass(drag?: LibraryItemDragBind): string {
  if (!drag) return '';
  // Source : emplacement vide (le fantôme suit le curseur) — pas de focus/sélection.
  if (drag.isDragging || drag.isPending) return 'ordo-library-dragging-source';
  if (drag.isDropTarget) return 'ordo-library-drop-hot';
  if (drag.isDropCandidate) return 'ordo-library-drop-candidate';
  return '';
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} o`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} Ko`;
  return `${(n / (1024 * 1024)).toFixed(1)} Mo`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** Mobile : carte (nom + actions). Tablette : sans Taille. Ordinateur : toutes les colonnes.
 * Colonne actions fixe pour aligner l’en-tête et les lignes (⋮ = 2.5rem, CTA = 5.5rem).
 * Classes entières (Tailwind JIT) — pas d’interpolation. */
function rowGrid(withActions: boolean, actionsWide: boolean): string {
  if (!withActions) {
    return 'grid-cols-1 md:grid-cols-[minmax(0,1fr)_7rem_7.5rem] lg:grid-cols-[minmax(0,1fr)_7rem_5.5rem_7.5rem]';
  }
  if (actionsWide) {
    return 'grid-cols-[minmax(0,1fr)_5.5rem] md:grid-cols-[minmax(0,1fr)_7rem_7.5rem_5.5rem] lg:grid-cols-[minmax(0,1fr)_7rem_5.5rem_7.5rem_5.5rem]';
  }
  return 'grid-cols-[minmax(0,1fr)_2.5rem] md:grid-cols-[minmax(0,1fr)_7rem_7.5rem_2.5rem] lg:grid-cols-[minmax(0,1fr)_7rem_5.5rem_7.5rem_2.5rem]';
}

const iconPastilleClass =
  'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg';

export type RowRenameHelpers = {
  startRename: () => void;
  /** Grille : ⋯ horizontal · Liste : ⋮ vertical. */
  ellipsis: 'vertical' | 'horizontal';
};

type RenameTarget =
  { kind: 'document'; id: string } | { kind: 'folder'; id: string } | null;

export type LibraryDocumentSelection = {
  active: boolean;
  selectedIds: ReadonlySet<string>;
  onToggle: (doc: DocumentSummary) => void;
  /** Appui long hors mode → entre en sélection avec ce Document. */
  onLongPressEnter?: (doc: DocumentSummary) => void;
};

const SELECT_LONG_PRESS_MS = 500;
const SELECT_LONG_PRESS_MOVE_PX = 14;

type LibraryRowShellProps = {
  href: string;
  variant: 'folder' | 'document';
  icon: ReactNode;
  title: string;
  subtitle?: ReactNode;
  /** Sous-titre aussi visible sous `md` (chemin À ranger). */
  subtitleOnMobile?: boolean;
  status: ReactNode;
  mobileStatus?: ReactNode;
  size: ReactNode;
  updatedAt: string;
  withActions: boolean;
  actionsWide?: boolean;
  action?: ReactNode;
  details?: ReactNode;
  renaming: boolean;
  onStartRename: () => void;
  onCancelRename: () => void;
  onSaveTitle: (next: string) => Promise<void>;
  drag?: LibraryItemDragBind;
  /** Mode sélection (Documents seulement). */
  select?: {
    active: boolean;
    selected: boolean;
    onToggle: () => void;
    onLongPressEnter?: () => void;
  };
};

function SelectionCheck({ selected }: { selected: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
        selected
          ? 'border-[var(--action-primary)] bg-[var(--action-primary)] text-[var(--text-on-brand)]'
          : 'border-[var(--border-default)] bg-[var(--background-elevated)]'
      }`}
    >
      {selected ? (
        <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" aria-hidden>
          <path
            d="M3.5 8.5 6.5 11.5 12.5 4.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : null}
    </span>
  );
}

function LibraryRowShell({
  href,
  variant,
  icon,
  title,
  subtitle,
  subtitleOnMobile = false,
  status,
  mobileStatus,
  size,
  updatedAt,
  withActions,
  actionsWide = false,
  action,
  details,
  renaming,
  onStartRename,
  onCancelRename,
  onSaveTitle,
  drag,
  select,
}: LibraryRowShellProps) {
  const cardClass =
    variant === 'folder'
      ? 'border border-[var(--border-default)] bg-[var(--background-elevated)]'
      : select?.selected
        ? 'border border-[var(--action-primary)] bg-[var(--action-primary)]/5'
        : 'border border-[var(--border-default)] bg-transparent';

  const titleClass =
    variant === 'folder'
      ? 'line-clamp-2 break-words font-semibold text-[var(--text-primary)]'
      : 'line-clamp-2 break-words font-medium text-[var(--text-primary)]';

  const isSource = Boolean(drag?.isDragging || drag?.isPending);
  const dimmed = isSource || Boolean(drag?.isNonTarget);
  const selecting = Boolean(select?.active);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressOriginRef = useRef<{ x: number; y: number } | null>(null);

  function clearSelectLongPress() {
    if (longPressTimerRef.current != null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    longPressOriginRef.current = null;
  }

  function onSelectPointerDown(e: ReactPointerEvent) {
    if (selecting || renaming || !select?.onLongPressEnter) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    clearSelectLongPress();
    longPressOriginRef.current = { x: e.clientX, y: e.clientY };
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      tapHaptic(14);
      select.onLongPressEnter?.();
    }, SELECT_LONG_PRESS_MS);
  }

  function onSelectPointerMove(e: ReactPointerEvent) {
    const origin = longPressOriginRef.current;
    if (!origin || longPressTimerRef.current == null) return;
    const dx = e.clientX - origin.x;
    const dy = e.clientY - origin.y;
    if (dx * dx + dy * dy > SELECT_LONG_PRESS_MOVE_PX ** 2) {
      clearSelectLongPress();
    }
  }

  const style: CSSProperties | undefined = {
    touchAction: 'manipulation',
    opacity: dimmed ? (isSource ? undefined : 0.48) : undefined,
  };

  const dragOn = Boolean(drag) && !renaming && !selecting;

  return (
    <div
      ref={drag?.setNodeRef}
      style={style}
      className={`relative grid ${rowGrid(withActions && !selecting, actionsWide)} items-center gap-3 rounded-2xl px-4 py-3 text-sm outline-none transition-[colors,box-shadow,opacity,border-color,background-color] duration-150 hover:border-[var(--text-brand)]/40 focus:outline-none focus-visible:outline-none ${renaming ? '' : 'cursor-pointer'} ${dragOn ? 'cursor-grab active:cursor-grabbing' : ''} ${cardClass} ${dragSurfaceClass(selecting ? undefined : drag)}`}
      {...(dragOn ? (drag?.attributes ?? {}) : {})}
      {...(dragOn ? (drag?.listeners ?? {}) : {})}
      {...(selecting
        ? { role: 'option' as const, 'aria-selected': select?.selected }
        : {})}
      onPointerDown={onSelectPointerDown}
      onPointerMove={onSelectPointerMove}
      onPointerUp={clearSelectLongPress}
      onPointerCancel={clearSelectLongPress}
      onClick={
        selecting
          ? (e) => {
              e.preventDefault();
              select?.onToggle();
            }
          : undefined
      }
    >
      <LibraryDropHereHint
        show={Boolean(drag?.isDropTarget) && !isSource && !selecting}
        className={withActions ? 'top-1.5 right-11' : 'top-1.5 right-1.5'}
      />
      {/* Lien étiré : toute la carte ouvre le dossier / document. */}
      {!renaming && !selecting ? (
        <Link
          href={href}
          aria-label={title}
          className="absolute inset-0 z-0 rounded-2xl"
          draggable={false}
          onClick={(e) => {
            if (drag?.isDragging || drag?.isPending) e.preventDefault();
          }}
        />
      ) : null}
      <div
        className={`relative z-[1] flex min-w-0 items-center gap-3 ${renaming ? 'pointer-events-auto' : 'pointer-events-none'} ${isSource ? 'ordo-library-dragging-source__face' : ''}`}
      >
        {selecting ? (
          <SelectionCheck selected={Boolean(select?.selected)} />
        ) : null}
        <span aria-hidden className="shrink-0">
          {icon}
        </span>
        <span className="min-w-0 flex-1">
          <InlineRename
            value={title}
            editing={renaming}
            onStart={onStartRename}
            onCancel={onCancelRename}
            onSave={onSaveTitle}
            displayClassName={titleClass}
            renameLabel={
              variant === 'folder'
                ? 'Renommer le dossier'
                : 'Renommer le document'
            }
            showIcon={false}
          />
          {subtitle && !renaming ? (
            <div
              className={`mt-0.5 min-w-0 ${subtitleOnMobile ? '' : 'max-md:hidden'}`}
            >
              {typeof subtitle === 'string' ? (
                <span className="block truncate text-xs font-normal text-[var(--text-tertiary)]">
                  {subtitle}
                </span>
              ) : (
                subtitle
              )}
            </div>
          ) : null}
          {!renaming ? (
            <span className="mt-1 flex items-center gap-2 text-xs font-normal text-[var(--text-tertiary)] md:hidden">
              {mobileStatus}
              <span>{formatDate(updatedAt)}</span>
            </span>
          ) : null}
        </span>
      </div>
      <div className="relative z-[1] hidden pointer-events-none text-[var(--text-secondary)] md:block">
        {status}
      </div>
      <div className="relative z-[1] hidden pointer-events-none text-[var(--text-secondary)] lg:block">
        {size}
      </div>
      <div className="relative z-[1] hidden pointer-events-none text-[var(--text-secondary)] md:block">
        {formatDate(updatedAt)}
      </div>
      {withActions && !selecting && !isSource ? (
        <div
          className="relative z-10 flex shrink-0 justify-self-end"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {action}
        </div>
      ) : withActions && !selecting ? (
        <div className="relative z-10 shrink-0 justify-self-end" aria-hidden />
      ) : null}
      {details ? (
        <div className="relative z-10 col-span-full">{details}</div>
      ) : null}
    </div>
  );
}

function FolderLibraryRow({
  folder,
  withActions,
  action,
  renaming,
  onStartRename,
  onCancelRename,
  onSaveTitle,
  drag,
}: {
  folder: FolderSummary;
  withActions: boolean;
  action?: ReactNode;
  renaming: boolean;
  onStartRename: () => void;
  onCancelRename: () => void;
  onSaveTitle: (next: string) => Promise<void>;
  drag?: LibraryItemDragBind;
}) {
  return (
    <LibraryRowShell
      withActions={withActions}
      action={action}
      href={`/folders/${folder.id}`}
      variant="folder"
      title={folder.name}
      updatedAt={folder.updatedAt}
      status={<span className="text-[var(--text-tertiary)]">—</span>}
      size={<span className="text-[var(--text-tertiary)]">—</span>}
      icon={
        <span
          aria-hidden
          className={`${iconPastilleClass} bg-[var(--action-primary)]`}
        >
          <Folder
            size={16}
            fill="currentColor"
            strokeWidth={0}
            className="text-[var(--text-on-brand)]"
          />
        </span>
      }
      renaming={renaming}
      onStartRename={onStartRename}
      onCancelRename={onCancelRename}
      onSaveTitle={onSaveTitle}
      drag={drag}
    />
  );
}

function FolderLibraryRowDnd(
  props: Omit<Parameters<typeof FolderLibraryRow>[0], 'drag'>,
) {
  const drag = useLibraryFolderItem(
    {
      kind: 'folder',
      id: props.folder.id,
      name: props.folder.name,
      parentId: props.folder.parentId,
    },
    props.renaming,
  );
  return <FolderLibraryRow {...props} drag={drag} />;
}

function DocumentMarks({ doc }: { doc: DocumentSummary }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {doc.openedAt == null ? <NouveauBadge /> : null}
      {doc.aRanger ? <ARangerBadge /> : null}
      {doc.source === 'gmail' ? <MailBadge /> : null}
      <StatusBadge status={doc.readingStatus} />
    </span>
  );
}

function DocumentLibraryRow({
  doc,
  href,
  withActions,
  actionsWide,
  action,
  subtitle,
  subtitleOnMobile,
  details,
  renaming,
  onStartRename,
  onCancelRename,
  onSaveTitle,
  drag,
  select,
}: {
  doc: DocumentSummary;
  href: string;
  withActions: boolean;
  actionsWide?: boolean;
  action?: ReactNode;
  subtitle?: ReactNode;
  subtitleOnMobile?: boolean;
  details?: ReactNode;
  renaming: boolean;
  onStartRename: () => void;
  onCancelRename: () => void;
  onSaveTitle: (next: string) => Promise<void>;
  drag?: LibraryItemDragBind;
  select?: LibraryRowShellProps['select'];
}) {
  return (
    <LibraryRowShell
      href={href}
      variant="document"
      title={doc.title}
      subtitle={subtitle ?? doc.originalFilename}
      subtitleOnMobile={subtitleOnMobile}
      updatedAt={doc.updatedAt}
      status={<DocumentMarks doc={doc} />}
      mobileStatus={<DocumentMarks doc={doc} />}
      size={formatBytes(doc.sizeBytes)}
      icon={
        <span
          aria-hidden
          className={`${iconPastilleClass} bg-[var(--status-success-subtle)]`}
        >
          <FileIcon size={16} strokeWidth={1.75} color="var(--icon-brand)" />
        </span>
      }
      withActions={withActions}
      actionsWide={actionsWide}
      action={action}
      details={details}
      renaming={renaming}
      onStartRename={onStartRename}
      onCancelRename={onCancelRename}
      onSaveTitle={onSaveTitle}
      drag={drag}
      select={select}
    />
  );
}

function DocumentLibraryRowDnd(
  props: Omit<Parameters<typeof DocumentLibraryRow>[0], 'drag'>,
) {
  const drag = useLibraryDocumentDrag(
    {
      kind: 'document',
      id: props.doc.id,
      title: props.doc.title,
      folderId: props.doc.folderId,
    },
    props.renaming || Boolean(props.select?.active),
  );
  return <DocumentLibraryRow {...props} drag={drag} />;
}

function documentSelectBind(
  selection: LibraryDocumentSelection | undefined,
  doc: DocumentSummary,
): LibraryRowShellProps['select'] | undefined {
  if (!selection) return undefined;
  return {
    active: selection.active,
    selected: selection.selectedIds.has(doc.id),
    onToggle: () => selection.onToggle(doc),
    onLongPressEnter: selection.onLongPressEnter
      ? () => selection.onLongPressEnter?.(doc)
      : undefined,
  };
}

/** Hauteur unique icône Folder / feuille aperçu → titres alignés. */
const GRID_MEDIA_H = 'h-14 w-full shrink-0';
/** Grille tactile : menu avant le délai drag (550 ms dans library-dnd). */
const GRID_LONG_PRESS_MS = 450;
const GRID_LONG_PRESS_MOVE_PX = 12;

/**
 * Tuile grille : média + nom. Actions via ⋮ overlay (hover / focus) ou long-press.
 */
function LibraryTile({
  href,
  variant,
  title,
  documentId,
  updatedAt,
  action,
  details,
  renaming,
  onCancelRename,
  onSaveTitle,
  drag,
  select,
}: {
  href: string;
  variant: 'folder' | 'document';
  title: string;
  documentId?: string;
  updatedAt?: string;
  action?: ReactNode;
  details?: ReactNode;
  renaming: boolean;
  onCancelRename: () => void;
  onSaveTitle: (next: string) => Promise<void>;
  drag?: LibraryItemDragBind;
  select?: LibraryRowShellProps['select'];
}) {
  /** 2 lignes de `text-xs` / `leading-tight` — hauteur fixe = écarts de grille stables. */
  const titleClass =
    'line-clamp-2 h-full w-full overflow-hidden break-words text-center text-xs font-medium leading-tight text-[var(--text-primary)]';

  const isSource = Boolean(drag?.isDragging || drag?.isPending);
  const dimmed = isSource || Boolean(drag?.isNonTarget);
  const selecting = Boolean(select?.active);
  const actionHostRef = useRef<HTMLDivElement>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressOriginRef = useRef<{ x: number; y: number } | null>(null);
  const suppressOpenClickRef = useRef(false);

  function clearLongPress() {
    if (longPressTimerRef.current != null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    longPressOriginRef.current = null;
  }

  function openTileMenu() {
    const btn = actionHostRef.current?.querySelector<HTMLButtonElement>(
      'button[aria-haspopup="menu"]',
    );
    if (!btn) return;
    tapHaptic(14);
    if (btn.getAttribute('aria-expanded') !== 'true') {
      btn.click();
    }
  }

  function onTilePointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (renaming || isSource) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if ((e.target as Element | null)?.closest?.('[aria-haspopup="menu"]')) {
      return;
    }
    // Document : appui long → mode sélection (prioritaire sur le ⋮).
    if (variant === 'document' && !selecting && select?.onLongPressEnter) {
      longPressOriginRef.current = { x: e.clientX, y: e.clientY };
      clearLongPress();
      longPressTimerRef.current = window.setTimeout(() => {
        longPressTimerRef.current = null;
        longPressOriginRef.current = null;
        suppressOpenClickRef.current = true;
        tapHaptic(14);
        select.onLongPressEnter?.();
      }, SELECT_LONG_PRESS_MS);
      return;
    }
    if (selecting || !action) return;
    longPressOriginRef.current = { x: e.clientX, y: e.clientY };
    clearLongPress();
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      longPressOriginRef.current = null;
      suppressOpenClickRef.current = true;
      openTileMenu();
    }, GRID_LONG_PRESS_MS);
  }

  function onTilePointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const origin = longPressOriginRef.current;
    if (!origin || longPressTimerRef.current == null) return;
    const dx = e.clientX - origin.x;
    const dy = e.clientY - origin.y;
    if (dx * dx + dy * dy > GRID_LONG_PRESS_MOVE_PX * GRID_LONG_PRESS_MOVE_PX) {
      clearLongPress();
    }
  }

  const dragOn = Boolean(drag) && !renaming && !selecting;

  return (
    <div
      ref={drag?.setNodeRef}
      style={{
        touchAction: 'manipulation',
        opacity: dimmed && !isSource ? 0.48 : undefined,
      }}
      className={`relative -m-1 flex w-full flex-col items-center rounded-xl p-2 outline-none transition-[box-shadow,opacity,background-color,border-color] duration-150 focus:outline-none focus-visible:outline-none ${select?.selected ? 'bg-[var(--action-primary)]/10 ring-1 ring-[var(--action-primary)]/40' : ''} ${dragSurfaceClass(selecting ? undefined : drag)}`}
      {...(dragOn ? (drag?.attributes ?? {}) : {})}
      {...(selecting
        ? { role: 'option' as const, 'aria-selected': select?.selected }
        : {})}
      onPointerDown={(e) => {
        onTilePointerDown(e);
        if (renaming || selecting) return;
        const dndDown = drag?.listeners?.onPointerDown;
        if (typeof dndDown === 'function') {
          dndDown(e as never);
        }
      }}
      onPointerMove={(e) => {
        onTilePointerMove(e);
        if (renaming || selecting) return;
        const dndMove = drag?.listeners?.onPointerMove;
        if (typeof dndMove === 'function') {
          dndMove(e as never);
        }
      }}
      onPointerUp={(e) => {
        clearLongPress();
        if (renaming || selecting) return;
        const dndUp = drag?.listeners?.onPointerUp;
        if (typeof dndUp === 'function') {
          dndUp(e as never);
        }
      }}
      onPointerCancel={(e) => {
        clearLongPress();
        if (renaming || selecting) return;
        const dndCancel = drag?.listeners?.onPointerCancel;
        if (typeof dndCancel === 'function') {
          dndCancel(e as never);
        }
      }}
      onClick={
        selecting
          ? (e) => {
              e.preventDefault();
              select?.onToggle();
            }
          : undefined
      }
      onContextMenu={(e) => {
        if (renaming || selecting || !action || isSource) return;
        e.preventDefault();
        suppressOpenClickRef.current = true;
        openTileMenu();
      }}
    >
      <LibraryDropHereHint
        show={Boolean(drag?.isDropTarget) && !isSource && !selecting}
        className="top-0 right-0"
      />
      {selecting ? (
        <span className="pointer-events-none absolute top-1 left-1 z-20">
          <SelectionCheck selected={Boolean(select?.selected)} />
        </span>
      ) : null}
      <div
        className={`group relative flex w-full flex-col items-center gap-1.5 ${renaming ? '' : 'cursor-pointer'} ${dragOn ? 'cursor-grab active:cursor-grabbing' : ''} ${isSource ? 'ordo-library-dragging-source__face' : ''}`}
      >
        {!renaming && !selecting ? (
          <Link
            href={href}
            aria-label={title}
            className="absolute inset-0 z-0 rounded-lg"
            draggable={false}
            tabIndex={isSource ? -1 : undefined}
            onClick={(e) => {
              if (suppressOpenClickRef.current) {
                e.preventDefault();
                suppressOpenClickRef.current = false;
                return;
              }
              if (drag?.isDragging || drag?.isPending) e.preventDefault();
            }}
          />
        ) : null}
        <div
          className={`relative z-[1] flex w-full flex-col items-center gap-1.5 ${renaming ? 'pointer-events-auto' : 'pointer-events-none'}`}
        >
          <span
            aria-hidden={variant === 'folder'}
            className={`relative ${GRID_MEDIA_H} flex items-center justify-center`}
          >
            {variant === 'folder' ? (
              <Folder
                fill="currentColor"
                strokeWidth={0}
                className="h-full w-auto text-[var(--action-primary)]"
                aria-hidden
              />
            ) : (
              <span className="aspect-[3/4] h-full overflow-hidden border border-[var(--border-default)] bg-[var(--background-elevated)] shadow-[0_1px_2px_rgba(60,50,40,0.06)]">
                {documentId ? (
                  <DocumentGridThumb
                    documentId={documentId}
                    title={title}
                    updatedAt={updatedAt}
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center">
                    <FileIcon
                      size={20}
                      strokeWidth={1.25}
                      className="text-[var(--icon-brand)]"
                    />
                  </span>
                )}
              </span>
            )}
            {action && !isSource && !selecting ? (
              <div
                ref={actionHostRef}
                className={
                  /* Overlay sur le média : hover / focus / menu ouvert. Tactile : long-press. */
                  'absolute top-0.5 right-0.5 z-20 rounded-md bg-[var(--background-elevated)]/90 opacity-0 shadow-sm transition-opacity ' +
                  'pointer-events-none ' +
                  'group-hover:pointer-events-auto group-hover:opacity-100 ' +
                  'group-focus-within:pointer-events-auto group-focus-within:opacity-100 ' +
                  'has-[[aria-expanded=true]]:pointer-events-auto has-[[aria-expanded=true]]:opacity-100'
                }
                onPointerDown={(e) => e.stopPropagation()}
              >
                {action}
              </div>
            ) : null}
          </span>
          <div
            className="h-8 w-full min-w-0 shrink-0 overflow-hidden"
            title={title}
          >
            <InlineRename
              value={title}
              editing={renaming}
              onStart={() => {}}
              onCancel={onCancelRename}
              onSave={onSaveTitle}
              displayClassName={titleClass}
              showIcon={false}
            />
          </div>
        </div>
      </div>
      {details ? (
        <div className="mt-1 w-full max-w-[5.5rem] px-0.5">{details}</div>
      ) : null}
    </div>
  );
}

function LibraryFolderTileDnd({
  folder,
  ...rest
}: {
  folder: FolderSummary;
  href: string;
  title: string;
  action?: ReactNode;
  renaming: boolean;
  onCancelRename: () => void;
  onSaveTitle: (next: string) => Promise<void>;
}) {
  const drag = useLibraryFolderItem(
    {
      kind: 'folder',
      id: folder.id,
      name: folder.name,
      parentId: folder.parentId,
    },
    rest.renaming,
  );
  return <LibraryTile {...rest} variant="folder" drag={drag} />;
}

function LibraryDocumentTileDnd({
  doc,
  ...rest
}: {
  doc: DocumentSummary;
  href: string;
  title: string;
  documentId: string;
  updatedAt: string;
  action?: ReactNode;
  details?: ReactNode;
  renaming: boolean;
  onCancelRename: () => void;
  onSaveTitle: (next: string) => Promise<void>;
  select?: LibraryRowShellProps['select'];
}) {
  const drag = useLibraryDocumentDrag(
    {
      kind: 'document',
      id: doc.id,
      title: doc.title,
      folderId: doc.folderId,
    },
    rest.renaming || Boolean(rest.select?.active),
  );
  return <LibraryTile {...rest} variant="document" drag={drag} />;
}

type DocumentsTableProps<TDoc extends DocumentSummary = DocumentSummary> = {
  documents: TDoc[];
  folders?: FolderSummary[];
  emptyMessage: string;
  emptyAction?:
    { label: string; href: string } | { label: string; onClick: () => void };
  /** Colonne ⋮ des lignes Document. `helpers.startRename` pour le menu Renommer. */
  renderDocumentActions?: (doc: TDoc, helpers: RowRenameHelpers) => ReactNode;
  /** Colonne ⋮ des lignes Folder. */
  renderFolderActions?: (
    folder: FolderSummary,
    helpers: RowRenameHelpers,
  ) => ReactNode;
  documentSubtitle?: (doc: TDoc) => ReactNode;
  /** Sous-titre aussi sous `md` (ex. chemin proposé À ranger). */
  subtitleOnMobile?: boolean;
  /** Colonne actions plus large (CTA « Ranger » au lieu du ⋮). */
  actionsWide?: boolean;
  renderDocumentDetails?: (doc: TDoc) => ReactNode;
  /** Après un rename réussi (recharger la liste). */
  onRenamed?: () => void | Promise<void>;
  /** Désactive l’édition inline (ex. résultats de recherche). */
  allowRename?: boolean;
  /** Liste (défaut) ou grille de tuiles. */
  layout?: LibraryLayout;
  /** Mode sélection multiple (Documents seulement). */
  selection?: LibraryDocumentSelection;
};

export function DocumentsTable<TDoc extends DocumentSummary = DocumentSummary>({
  documents,
  folders = [],
  emptyMessage,
  emptyAction,
  renderDocumentActions,
  renderFolderActions,
  documentSubtitle,
  subtitleOnMobile = false,
  actionsWide = false,
  renderDocumentDetails,
  onRenamed,
  allowRename = true,
  layout = 'list',
  selection,
}: DocumentsTableProps<TDoc>) {
  const pathname = usePathname();
  const returnTo = returnPathFor(pathname);
  const documentHref = (id: string) =>
    withReturnTo(`/documents/${id}`, returnTo);
  const libraryDnd = useLibraryDnd();
  const selecting = Boolean(selection?.active);
  const dndOn = Boolean(libraryDnd?.enabled) && !selecting;
  const showEmpty = documents.length === 0 && folders.length === 0;
  const withActions = Boolean(renderDocumentActions ?? renderFolderActions);
  const [renaming, setRenaming] = useState<RenameTarget>(null);
  const renameEnabled = allowRename && Boolean(onRenamed);
  const ellipsis = layout === 'grid' ? 'horizontal' : 'vertical';

  async function saveDocumentTitle(id: string, title: string) {
    await updateDocument(id, { title });
    tapHaptic();
    setRenaming(null);
    await onRenamed?.();
  }

  async function saveFolderName(id: string, name: string) {
    await updateFolder(id, { name });
    tapHaptic();
    setRenaming(null);
    await onRenamed?.();
  }

  if (showEmpty) {
    return <EmptyState message={emptyMessage} action={emptyAction} />;
  }

  if (layout === 'grid') {
    return (
      <div
        className="ordo-list-stagger grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-x-3 gap-y-3"
        role={selecting ? 'listbox' : undefined}
        aria-multiselectable={selecting || undefined}
        aria-label={selecting ? 'Sélection de documents' : undefined}
      >
        {folders.map((f) => {
          const startRename = () => {
            if (!renameEnabled || selecting) return;
            setRenaming({ kind: 'folder', id: f.id });
          };
          const renamingThis =
            renaming?.kind === 'folder' && renaming.id === f.id;
          const common = {
            href: `/folders/${f.id}`,
            title: f.name,
            action: selecting
              ? undefined
              : renderFolderActions?.(f, { startRename, ellipsis }),
            renaming: renamingThis,
            onCancelRename: () => setRenaming(null),
            onSaveTitle: (name: string) => saveFolderName(f.id, name),
          };
          return dndOn ? (
            <LibraryFolderTileDnd
              key={`folder-${f.id}`}
              folder={f}
              {...common}
            />
          ) : (
            <LibraryTile key={`folder-${f.id}`} variant="folder" {...common} />
          );
        })}
        {documents.map((d) => {
          const startRename = () => {
            if (!renameEnabled || selecting) return;
            setRenaming({ kind: 'document', id: d.id });
          };
          const renamingThis =
            renaming?.kind === 'document' && renaming.id === d.id;
          const select = documentSelectBind(selection, d);
          const common = {
            href: documentHref(d.id),
            title: d.title,
            documentId: d.id,
            updatedAt: d.updatedAt,
            action: selecting
              ? undefined
              : renderDocumentActions?.(d, { startRename, ellipsis }),
            details: renderDocumentDetails?.(d),
            renaming: renamingThis,
            onCancelRename: () => setRenaming(null),
            onSaveTitle: (title: string) => saveDocumentTitle(d.id, title),
            select,
          };
          return dndOn ? (
            <LibraryDocumentTileDnd key={d.id} doc={d} {...common} />
          ) : (
            <LibraryTile key={d.id} variant="document" {...common} />
          );
        })}
      </div>
    );
  }

  const listActions = withActions && !selecting;

  return (
    <div className="space-y-2">
      <div
        className={`hidden md:grid ${rowGrid(listActions, actionsWide)} gap-3 px-4 text-xs font-medium tracking-wide text-[var(--text-tertiary)] uppercase`}
      >
        <span>Nom</span>
        <span>Statut</span>
        <span className="hidden lg:block">Taille</span>
        <span>Modifié</span>
        {listActions ? <span className="sr-only">Actions</span> : null}
      </div>
      <div
        className="ordo-list-stagger space-y-2"
        role={selecting ? 'listbox' : undefined}
        aria-multiselectable={selecting || undefined}
        aria-label={selecting ? 'Sélection de documents' : undefined}
      >
        {folders.map((f) => {
          const startRename = () => {
            if (!renameEnabled || selecting) return;
            setRenaming({ kind: 'folder', id: f.id });
          };
          const rowProps = {
            folder: f,
            withActions: listActions,
            action: selecting
              ? undefined
              : renderFolderActions?.(f, { startRename, ellipsis }),
            renaming: renaming?.kind === 'folder' && renaming.id === f.id,
            onStartRename: startRename,
            onCancelRename: () => setRenaming(null),
            onSaveTitle: (name: string) => saveFolderName(f.id, name),
          };
          return dndOn ? (
            <FolderLibraryRowDnd key={`folder-${f.id}`} {...rowProps} />
          ) : (
            <FolderLibraryRow key={`folder-${f.id}`} {...rowProps} />
          );
        })}
        {documents.map((d) => {
          const startRename = () => {
            if (!renameEnabled || selecting) return;
            setRenaming({ kind: 'document', id: d.id });
          };
          const rowProps = {
            doc: d,
            href: documentHref(d.id),
            withActions: listActions,
            actionsWide,
            action: selecting
              ? undefined
              : renderDocumentActions?.(d, { startRename, ellipsis }),
            subtitle: documentSubtitle?.(d),
            subtitleOnMobile,
            details: renderDocumentDetails?.(d),
            renaming: renaming?.kind === 'document' && renaming.id === d.id,
            onStartRename: startRename,
            onCancelRename: () => setRenaming(null),
            onSaveTitle: (title: string) => saveDocumentTitle(d.id, title),
            select: documentSelectBind(selection, d),
          };
          return dndOn ? (
            <DocumentLibraryRowDnd key={d.id} {...rowProps} />
          ) : (
            <DocumentLibraryRow key={d.id} {...rowProps} />
          );
        })}
      </div>
    </div>
  );
}
