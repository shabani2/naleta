-- Recherche M5 : dictionnaire français sans accents et index calculés, sans données privées.
-- Les expressions SQL ne sont pas représentables par Prisma : migration SQL conservée.
CREATE EXTENSION IF NOT EXISTS unaccent WITH SCHEMA public;
CREATE TEXT SEARCH CONFIGURATION public.naleta_french (COPY = pg_catalog.french);
ALTER TEXT SEARCH CONFIGURATION public.naleta_french
  ALTER MAPPING FOR hword, hword_part, word
  WITH public.unaccent, pg_catalog.french_stem;

CREATE FUNCTION public.naleta_search_vector(title text, summary text, body text, extra text)
RETURNS tsvector LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  SELECT setweight(to_tsvector('public.naleta_french'::regconfig, coalesce(title, '')), 'A')
      || setweight(to_tsvector('public.naleta_french'::regconfig, coalesce(summary, '') || ' ' || coalesce(extra, '')), 'B')
      || setweight(to_tsvector('public.naleta_french'::regconfig, coalesce(body, '')), 'C');
$$;

CREATE INDEX "Article_search_gin" ON "Article" USING GIN
  (public.naleta_search_vector("title", "excerpt", "bodyText", '')) WHERE "status" = 'PUBLISHED';
CREATE INDEX "Portrait_search_gin" ON "Portrait" USING GIN
  (public.naleta_search_vector("fullName", "bioExcerpt", "bodyText", "profession")) WHERE "status" = 'PUBLISHED';
CREATE INDEX "Video_search_gin" ON "Video" USING GIN
  (public.naleta_search_vector("title", "excerpt", "descriptionText" || ' ' || coalesce("transcript", ''), '')) WHERE "status" = 'PUBLISHED';
