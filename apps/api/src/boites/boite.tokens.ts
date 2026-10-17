import type { BoiteConfig } from './boite-config';

export const BOITE_CONFIG = Symbol('BOITE_CONFIG');

/** Toujours fourni : `config` est null tant que Gmail n'est pas activé. */
export type BoiteSettings = {
  config: BoiteConfig | null;
};
