-- Recherche plein texte sur le texte lu, insensible aux accents.
CREATE EXTENSION IF NOT EXISTS unaccent;

-- Les accents sont retirés mot par mot par le dictionnaire : ts_headline peut
-- ainsi citer le texte d'origine, accents compris.
CREATE TEXT SEARCH CONFIGURATION ordo_fr (COPY = french);
ALTER TEXT SEARCH CONFIGURATION ordo_fr
  ALTER MAPPING FOR hword, hword_part, word WITH unaccent, french_stem;

-- Mots bruts pour la recherche par préfixe : la racinisation française est
-- incohérente (« loyers » → loyer, mais « loyer » → loi).
CREATE TEXT SEARCH CONFIGURATION ordo_simple (COPY = simple);
ALTER TEXT SEARCH CONFIGURATION ordo_simple
  ALTER MAPPING FOR hword, hword_part, word WITH unaccent, simple;

ALTER TABLE "DocumentPage"
  ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (
    to_tsvector('ordo_fr', "text") || to_tsvector('ordo_simple', "text")
  ) STORED;

CREATE INDEX "DocumentPage_searchVector_idx" ON "DocumentPage" USING GIN ("searchVector");
