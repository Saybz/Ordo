/** Ce que le modèle a le droit de lire : Notices + quelques extraits (2 à 4). */
export type ComparisonMaterialDocument = {
  title: string;
  type: string;
  summary: string | null;
  facts: { label: string; value: string; page: number }[];
  excerpts: { page: number; text: string }[];
};

export type ComparisonMaterial = {
  documents: ComparisonMaterialDocument[];
  /** Objectif court de l’utilisateur, déjà nettoyé. */
  focus?: string | null;
};

/** Le modèle aligne les écarts. Il n'écrit rien, et il ne choisit pas les Documents. */
export type ComparisonModel = {
  compare(material: ComparisonMaterial): Promise<string>;
};

export const COMPARISON_MODEL = Symbol('COMPARISON_MODEL');
