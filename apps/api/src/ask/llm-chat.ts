import type { LlmConfig } from './llm-config';

const DEFAULT_MAX_COMPLETION_TOKENS = 2048;

/** gpt-oss (et cousins) dépensent le budget en raisonnement : sans plafond, `content` sort vide. */
export function isReasoningChatModel(model: string): boolean {
  const id = model.toLowerCase();
  return (
    id.includes('gpt-oss') || id.includes('qwen3') || id.startsWith('qwen/')
  );
}

export type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

/**
 * Corps chat/completions compatible OpenAI.
 * Pour un modèle à raisonnement : effort bas + assez de tokens pour la réponse visible.
 */
export function chatCompletionBody(
  config: LlmConfig,
  messages: ChatMessage[],
  options?: { temperature?: number; maxCompletionTokens?: number },
): Record<string, unknown> {
  const body: Record<string, unknown> = {
    model: config.model,
    temperature: options?.temperature ?? 0,
    messages,
  };
  if (isReasoningChatModel(config.model)) {
    body.reasoning_effort = 'low';
    body.max_completion_tokens =
      options?.maxCompletionTokens ?? DEFAULT_MAX_COMPLETION_TOKENS;
  }
  return body;
}

type AssistantMessage = {
  content?: unknown;
  reasoning?: unknown;
};

/**
 * Texte utile de la réponse. Si `content` est vide (budget mangé par le raisonnement),
 * on récupère les lignes structurées encore présentes dans `reasoning`.
 */
export function assistantMessageText(
  message: AssistantMessage | undefined,
): string | null {
  if (!message) return null;
  if (
    typeof message.content === 'string' &&
    message.content.trim().length > 0
  ) {
    return message.content.trim();
  }
  if (
    typeof message.reasoning === 'string' &&
    message.reasoning.trim().length > 0
  ) {
    return structuredTailFromReasoning(message.reasoning);
  }
  return null;
}

/** Dernières lignes exploitables : `aucune` ou lignes `écart | …`. */
export function structuredTailFromReasoning(reasoning: string): string | null {
  const lines = reasoning.split(/\n/).map((line) => line.trim());
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const line = lines[i] ?? '';
    if (/^aucune\.?$/i.test(line)) return 'aucune';
  }
  const ecarts: string[] = [];
  for (const line of lines) {
    if (/^(?:é|e)cart\s*\|/i.test(line)) ecarts.push(line);
  }
  if (ecarts.length > 0) return ecarts.join('\n');
  return null;
}
