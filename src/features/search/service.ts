import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { searchSchema, type ContentType, type SearchFilters } from "./schemas";

export interface SearchItem {
  id: string;
  type: ContentType;
  slug: string;
  title: string;
  excerpt: string;
  categoryId: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  province: string | null;
  mediaId: string | null;
  alt: string | null;
  publishedAt: Date;
}
export interface SearchResult {
  items: SearchItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
export const CONTENT_PATHS: Record<ContentType, string> = { article: "/histoires", portrait: "/portraits", video: "/videos" };
export function contentHref(item: Pick<SearchItem, "type" | "slug">): string {
  return `${CONTENT_PATHS[item.type]}/${encodeURIComponent(item.slug)}`;
}

// Noms de tables et expressions fixes. Toutes les valeurs externes restent paramétrées.
const sources = [
  { type: "article", table: '"Article"', title: 't."title"', excerpt: 't."excerpt"', body: 't."bodyText"', extra: "''", media: 't."coverMediaId"', province: "NULL::text" },
  { type: "portrait", table: '"Portrait"', title: 't."fullName"', excerpt: 't."bioExcerpt"', body: 't."bodyText"', extra: 't."profession"', media: 't."coverMediaId"', province: 't."province"' },
  { type: "video", table: '"Video"', title: 't."title"', excerpt: 't."excerpt"', body: 't."descriptionText" || \' \' || coalesce(t."transcript", \'\')', extra: "''", media: 't."thumbnailMediaId"', province: "NULL::text" },
] as const;

/** Sélection publique minimale ; jamais de contribution, auteur privé, notes ou corps JSON. */
export function publicSearchSql(filters?: SearchFilters): Prisma.Sql {
  const selected = sources.filter((source) => !filters?.type || source.type === filters.type)
    .filter((source) => !filters?.province || source.type === "portrait");
  if (!selected.length) return Prisma.sql`SELECT NULL::text AS id, NULL::text AS type, NULL::text AS slug, NULL::text AS title, NULL::text AS excerpt, NULL::text AS "categoryId", NULL::text AS "categoryName", NULL::text AS "categorySlug", NULL::text AS province, NULL::text AS "mediaId", NULL::text AS alt, NULL::timestamp AS "publishedAt", 0::real AS score WHERE false`;
  return Prisma.join(selected.map((source) => {
    const vector = Prisma.sql`t."searchVector"`;
    const query = Prisma.sql`websearch_to_tsquery('public.naleta_french'::regconfig, ${filters?.q ?? ""})`;
    return Prisma.sql`SELECT t."id", ${source.type}::text AS type, t."slug", ${Prisma.raw(source.title)} AS title,
      left(${Prisma.raw(source.excerpt)}, 300) AS excerpt, t."categoryId", c."name" AS "categoryName", c."slug" AS "categorySlug",
      ${Prisma.raw(source.province)} AS province, ${Prisma.raw(source.media)} AS "mediaId", m."altText" AS alt, t."publishedAt",
      ${filters?.q ? Prisma.sql`ts_rank_cd(${vector}, ${query}, 32)` : Prisma.sql`0::real`} AS score
      FROM ${Prisma.raw(source.table)} t
      LEFT JOIN "Category" c ON c.id = t."categoryId"
      LEFT JOIN "MediaAsset" m ON m.id = ${Prisma.raw(source.media)}
      WHERE t.status = 'PUBLISHED' AND t."publishedAt" <= CURRENT_TIMESTAMP
      ${filters?.categorie ? Prisma.sql`AND c.slug = ${filters.categorie} AND c."isActive" = true` : Prisma.empty}
      ${filters?.province ? Prisma.sql`AND ${Prisma.raw(source.province)} = ${filters.province}` : Prisma.empty}
      ${filters?.q ? Prisma.sql`AND ${vector} @@ ${query}` : Prisma.empty}`;
  }), " UNION ALL ");
}

export function searchQuerySql(filters: SearchFilters): Prisma.Sql {
  const order = filters.q && filters.tri === "pertinence" ? Prisma.sql`score DESC,` : Prisma.empty;
  // Une seule photographie SQL pour le total et la page, même hors limite.
  return Prisma.sql`WITH results AS (${publicSearchSql(filters)}),
    paged AS (SELECT * FROM results ORDER BY ${order} "publishedAt" DESC, type ASC, id ASC LIMIT ${filters.pageSize} OFFSET ${(filters.page - 1) * filters.pageSize})
    SELECT (SELECT count(*)::int FROM results) AS total,
      coalesce((SELECT jsonb_agg(to_jsonb(paged) ORDER BY ${order} "publishedAt" DESC, type ASC, id ASC) FROM paged), '[]'::jsonb) AS items`;
}

export async function searchPublished(raw: unknown): Promise<SearchResult> {
  const filters = searchSchema.parse(raw);
  const [row] = await db.$queryRaw<{ total: number; items: (Omit<SearchItem, "publishedAt"> & { publishedAt: string })[] }[]>(searchQuerySql(filters));
  return { items: (row?.items ?? []).map((item) => ({ ...item, publishedAt: new Date(item.publishedAt) })),
    total: row?.total ?? 0, page: filters.page, pageSize: filters.pageSize, totalPages: Math.max(1, Math.ceil((row?.total ?? 0) / filters.pageSize)) };
}

/** Liens explicites d’abord, puis publications récentes de même rubrique, quatre au total. */
export async function relatedPublished(type: ContentType, id: string): Promise<SearchItem[]> {
  return db.$queryRaw<SearchItem[]>(Prisma.sql`WITH content AS NOT MATERIALIZED (${publicSearchSql()}),
    source AS (SELECT * FROM content WHERE type = ${type} AND id = ${id}),
    links AS (
      SELECT 'portrait'::text AS type, "portraitId" AS id FROM "ArticlePortrait" WHERE ${type} = 'article' AND "articleId" = ${id}
      UNION SELECT 'article', "articleId" FROM "ArticlePortrait" WHERE ${type} = 'portrait' AND "portraitId" = ${id}
      UNION SELECT 'video', "videoId" FROM "VideoArticle" WHERE ${type} = 'article' AND "articleId" = ${id}
      UNION SELECT 'article', "articleId" FROM "VideoArticle" WHERE ${type} = 'video' AND "videoId" = ${id}
      UNION SELECT 'video', "videoId" FROM "VideoPortrait" WHERE ${type} = 'portrait' AND "portraitId" = ${id}
      UNION SELECT 'portrait', "portraitId" FROM "VideoPortrait" WHERE ${type} = 'video' AND "videoId" = ${id}
    )
    SELECT c.* FROM content c CROSS JOIN source s
    WHERE (c.type <> s.type OR c.id <> s.id)
      AND (EXISTS (SELECT 1 FROM links l WHERE l.type = c.type AND l.id = c.id)
        OR (s."categoryId" IS NOT NULL AND c."categoryId" = s."categoryId"))
    ORDER BY EXISTS (SELECT 1 FROM links l WHERE l.type = c.type AND l.id = c.id) DESC,
      c."publishedAt" DESC, c.type ASC, c.id ASC LIMIT 4`);
}
