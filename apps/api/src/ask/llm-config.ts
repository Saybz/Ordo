export type LlmConfig = {
  baseUrl: string;
  apiKey: string;
  model: string;
};

/** Null si l'une des trois variables manque : « Demander à Ordo » répond alors 503. */
export function loadLlmConfig(
  env: NodeJS.ProcessEnv = process.env,
): LlmConfig | null {
  const baseUrl = env.ORDO_LLM_BASE_URL?.trim().replace(/\/$/, '');
  const apiKey = env.ORDO_LLM_API_KEY?.trim();
  const model = env.ORDO_LLM_MODEL?.trim();
  if (!baseUrl || !apiKey || !model) return null;
  return { baseUrl, apiKey, model };
}
