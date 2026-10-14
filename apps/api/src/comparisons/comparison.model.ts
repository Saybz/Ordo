/** Ce que le modèle a le droit de lire : deux Notices, et quelques extraits. */
export type ComparisonMaterialDocument = {
  title: string;
  type: string;
  summary: string | null;
  facts: { label: string; value: string; page: number }[];
  excerpts: { page: number; text: string }[];
};

export type ComparisonMaterial = {
  documents: [ComparisonMaterialDocument, ComparisonMaterialDocument];
};

/** Le modèle aligne les écarts. Il n'écrit rien, et il ne choisit pas les Documents. */
export type ComparisonModel = {
  compare(material: ComparisonMaterial): Promise<string>;
};

export const COMPARISON_MODEL = Symbol('COMPARISON_MODEL');
