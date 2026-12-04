-- M5 : vecteurs maintenus par triggers transactionnels pour éviter leur recalcul en lecture.
-- Seuls les champs éditoriaux publiés alimentent les vecteurs. Aucune contribution.

ALTER TABLE "Article" ADD COLUMN "searchVector" tsvector NOT NULL DEFAULT ''::tsvector;
CREATE FUNCTION public.naleta_article_search_update() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW."searchVector" := CASE WHEN NEW."status" = 'PUBLISHED'
    THEN public.naleta_search_vector(NEW."title", NEW."excerpt", NEW."bodyText", '') ELSE ''::tsvector END;
  RETURN NEW;
END;
$$;
CREATE TRIGGER "Article_search_update" BEFORE INSERT OR UPDATE OF "title", "excerpt", "bodyText", "status"
  ON "Article" FOR EACH ROW EXECUTE FUNCTION public.naleta_article_search_update();
UPDATE "Article" SET "searchVector" = public.naleta_search_vector("title", "excerpt", "bodyText", '') WHERE "status" = 'PUBLISHED';
CREATE INDEX "Article_search_vector_gin" ON "Article" USING GIN ("searchVector");
DROP INDEX "Article_search_gin";

ALTER TABLE "Portrait" ADD COLUMN "searchVector" tsvector NOT NULL DEFAULT ''::tsvector;
CREATE FUNCTION public.naleta_portrait_search_update() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW."searchVector" := CASE WHEN NEW."status" = 'PUBLISHED'
    THEN public.naleta_search_vector(NEW."fullName", NEW."bioExcerpt", NEW."bodyText", NEW."profession") ELSE ''::tsvector END;
  RETURN NEW;
END;
$$;
CREATE TRIGGER "Portrait_search_update" BEFORE INSERT OR UPDATE OF "fullName", "bioExcerpt", "bodyText", "profession", "status"
  ON "Portrait" FOR EACH ROW EXECUTE FUNCTION public.naleta_portrait_search_update();
UPDATE "Portrait" SET "searchVector" = public.naleta_search_vector("fullName", "bioExcerpt", "bodyText", "profession") WHERE "status" = 'PUBLISHED';
CREATE INDEX "Portrait_search_vector_gin" ON "Portrait" USING GIN ("searchVector");
DROP INDEX "Portrait_search_gin";

ALTER TABLE "Video" ADD COLUMN "searchVector" tsvector NOT NULL DEFAULT ''::tsvector;
CREATE FUNCTION public.naleta_video_search_update() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW."searchVector" := CASE WHEN NEW."status" = 'PUBLISHED'
    THEN public.naleta_search_vector(NEW."title", NEW."excerpt", NEW."descriptionText" || ' ' || coalesce(NEW."transcript", ''), '') ELSE ''::tsvector END;
  RETURN NEW;
END;
$$;
CREATE TRIGGER "Video_search_update" BEFORE INSERT OR UPDATE OF "title", "excerpt", "descriptionText", "transcript", "status"
  ON "Video" FOR EACH ROW EXECUTE FUNCTION public.naleta_video_search_update();
UPDATE "Video" SET "searchVector" = public.naleta_search_vector("title", "excerpt", "descriptionText" || ' ' || coalesce("transcript", ''), '') WHERE "status" = 'PUBLISHED';
CREATE INDEX "Video_search_vector_gin" ON "Video" USING GIN ("searchVector");
DROP INDEX "Video_search_gin";
