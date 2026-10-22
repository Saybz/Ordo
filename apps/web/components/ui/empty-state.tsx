import { OrdoMark } from '@/components/brand/ordo-mark';

/** Zone vide de liste : marque figée + message (pas de pulse = pas de faux chargeur). */
export function EmptyState({ message }: { message: string }) {
  return (
    <div className="ordo-empty-in flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[var(--border-default)] px-5 py-10 text-center">
      <OrdoMark
        size={28}
        className="text-[var(--action-primary)] opacity-40"
      />
      <p className="max-w-sm text-sm text-[var(--text-tertiary)]">{message}</p>
    </div>
  );
}
