import { answerBlocks, type AnswerSpan } from '@/lib/answer-text';
import { PassageLink } from './passage-number';

function Spans({ spans }: { spans: AnswerSpan[] }) {
  return spans.map((span, index) => {
    if (span.kind === 'cite') return <PassageLink key={index} n={span.n} />;
    if (span.kind === 'strong') {
      return (
        <strong key={index} className="font-semibold">
          {span.text}
        </strong>
      );
    }
    return <span key={index}>{span.text}</span>;
  });
}

/** Réponse du modèle : paragraphes et listes, citations cliquables, gras sans astérisques. */
export function AnswerBody({
  answer,
  sourceCount,
}: {
  answer: string;
  sourceCount: number;
}) {
  return (
    <div className="space-y-3 text-[0.95rem] leading-relaxed text-[var(--text-primary)]">
      {answerBlocks(answer, sourceCount).map((block, index) =>
        block.kind === 'list' ? (
          <ul key={index} className="list-disc space-y-2 pl-5">
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex}>
                <Spans spans={item} />
              </li>
            ))}
          </ul>
        ) : (
          <p key={index}>
            <Spans spans={block.spans} />
          </p>
        ),
      )}
    </div>
  );
}
