import type { LlmConfig } from '../ask/llm-config';

/**
 * URL et modèle dédiés aux embeddings (ex. Ollama en local).
 * Sans ORDO_EMBEDDING_BASE_URL + ORDO_EMBEDDING_MODEL, le plein texte continue.
 * La clé est optionnelle (Ollama n'en exige pas) ; sinon ORDO_EMBEDDING_API_KEY
 * ou, à défaut, ORDO_LLM_API_KEY.
 */
export function loadEmbeddingConfig(
  env: NodeJS.ProcessEnv = process.env,
): LlmConfig | null {
  const baseUrl = env.ORDO_EMBEDDING_BASE_URL?.trim().replace(/\/$/, '');
  const model = env.ORDO_EMBEDDING_MODEL?.trim();
  if (!baseUrl || !model) return null;
  const apiKey =
    env.ORDO_EMBEDDING_API_KEY?.trim() ||
    env.ORDO_LLM_API_KEY?.trim() ||
    'local';
  return { baseUrl, apiKey, model };
}
