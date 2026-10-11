import { Sparkles } from 'lucide-react';
import { AnswerBody } from './answer-body';

/** Réponse rédigée, ou son absence quand le modèle n'a pas répondu. */
export function AnswerCard({
  answer,
  sourceCount,
}: {
  answer: string | null;
  sourceCount: number;
}) {
  if (answer == null) {
    return (
      <section className="rounded-2xl border border-dashed border-[var(--border-default)] px-5 py-4 text-sm text-[var(--text-secondary)]">
        La réponse rédigée n&apos;est pas disponible pour le moment. Les
        passages trouvés sont ci-dessous.
      </section>
    );
  }

  return (
    <section
      aria-label="Réponse"
      className="rounded-2xl border border-[var(--ai-border)]/40 bg-[var(--ai-subtle)] px-5 py-4"
    >
      <p className="mb-2 flex items-center gap-1.5 text-xs font-medium tracking-wide text-[var(--ai-default)] uppercase">
        <Sparkles aria-hidden className="h-3.5 w-3.5" strokeWidth={2} />
        Réponse
      </p>
      <AnswerBody answer={answer} sourceCount={sourceCount} />
      <p className="mt-3 border-t border-[var(--ai-border)]/25 pt-2.5 text-xs text-[var(--text-tertiary)]">
        Rédigée à partir de vos documents. Vérifiez la page citée.
      </p>
    </section>
  );
}
