/** nomic-embed-text-v1_5. Une autre taille est refusée, jamais écrite. */
export const EMBEDDING_DIMENSIONS = 768;

/** Texte envoyé au modèle d'embeddings. Une page administrative tient dedans. */
export const MAX_EMBED_CHARS = 8_000;

/**
 * Littéral pgvector, uniquement à partir de nombres finis.
 * La valeur part ensuite dans un paramètre SQL, jamais concaténée à la requête.
 */
export function toVectorLiteral(values: readonly number[]): string | null {
  if (values.length !== EMBEDDING_DIMENSIONS) return null;
  if (values.some((value) => !Number.isFinite(value))) return null;
  return `[${values.join(',')}]`;
}
