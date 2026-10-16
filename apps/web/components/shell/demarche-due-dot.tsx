import type { DemarcheDueUrgency } from '@/lib/demarche-due';

type DemarcheDueDotProps = {
  urgency: DemarcheDueUrgency;
  label: string;
  /** Position absolue sur une icône rail, ou en ligne. */
  placement?: 'inline' | 'rail';
  /**
   * `false` quand un texte visible dit déjà la même chose (page liste) :
   * le `title` reste pour le survol, sans doublon lecteur d'écran.
   */
  announce?: boolean;
};

/** Point rouge (dépassée) ou orange (≤ 7 jours). */
export function DemarcheDueDot({
  urgency,
  label,
  placement = 'inline',
  announce = true,
}: DemarcheDueDotProps) {
  const color =
    urgency === 'overdue'
      ? 'bg-[var(--status-error)]'
      : 'bg-[var(--status-warning-accent)]';

  return (
    <span
      title={label}
      aria-hidden={announce ? undefined : true}
      className={
        placement === 'rail'
          ? `absolute top-1.5 right-1.5 h-2 w-2 rounded-full ${color}`
          : `inline-block h-2 w-2 shrink-0 rounded-full ${color}`
      }
    >
      {announce ? <span className="sr-only">{label}</span> : null}
    </span>
  );
}
