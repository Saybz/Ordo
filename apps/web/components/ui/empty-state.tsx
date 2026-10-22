import Link from 'next/link';
import { OrdoMark } from '@/components/brand/ordo-mark';

type EmptyAction =
  | { label: string; href: string; onClick?: undefined }
  | { label: string; onClick: () => void; href?: undefined };

/** Zone vide de liste : marque figée + message (+ CTA optionnel). */
export function EmptyState({
  message,
  action,
}: {
  message: string;
  action?: EmptyAction;
}) {
  return (
    <div className="ordo-empty-in flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[var(--border-default)] px-5 py-10 text-center">
      <OrdoMark
        size={28}
        className="text-[var(--action-primary)] opacity-40"
      />
      <p className="max-w-sm text-sm text-[var(--text-tertiary)]">{message}</p>
      {action ? (
        action.href ? (
          <Link
            href={action.href}
            className="mt-1 inline-flex h-10 items-center rounded-xl bg-[var(--action-primary)] px-4 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)]"
          >
            {action.label}
          </Link>
        ) : (
          <button
            type="button"
            onClick={action.onClick}
            className="mt-1 inline-flex h-10 cursor-pointer items-center rounded-xl bg-[var(--action-primary)] px-4 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)]"
          >
            {action.label}
          </button>
        )
      ) : null}
    </div>
  );
}
