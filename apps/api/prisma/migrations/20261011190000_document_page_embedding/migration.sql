-- Sens des pages pour « Demander à Ordo », quand aucun mot de la question ne correspond.
-- 768 = nomic-embed-text-v1_5. Pas d'index : une bibliothèque personnelle se parcourt entière.
CREATE EXTENSION IF NOT EXISTS vector;

ALTER TABLE "DocumentPage"
  ADD COLUMN "embedding" vector(768);
