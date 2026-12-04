import { z } from "zod";
import { PROVINCES } from "@/features/portraits/schemas";

export const CONTENT_TYPES = ["article", "portrait", "video"] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];
export const TYPE_LABELS: Record<ContentType, string> = { article: "Histoire", portrait: "Portrait", video: "Vidéo" };
export const SEARCH_KEYS = ["q", "type", "categorie", "province", "tri", "page"] as const;
export type SearchParams = Record<string, string | string[] | undefined>;
const optional = <T extends z.ZodType>(schema: T) => z.preprocess((value) => value === "" ? undefined : value, schema.optional());
export const searchSchema = z.object({
  q: z.string().trim().transform((value) => value.replace(/\s+/gu, " ")).default("").pipe(
    z.string().max(100, "Recherche trop longue. Limitez-la à 100 caractères.").refine((value) => !value || value.length >= 2, "Recherche trop courte. Saisissez au moins 2 caractères.")),
  type: optional(z.enum(CONTENT_TYPES, { message: "Type inconnu. Choisissez une histoire, un portrait ou une vidéo." })),
  categorie: optional(z.string().max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Rubrique invalide. Choisissez une rubrique proposée.")),
  province: optional(z.enum(PROVINCES, { message: "Province inconnue. Choisissez une province proposée." })),
  tri: z.enum(["pertinence", "recent"], { message: "Tri inconnu. Choisissez la pertinence ou la date." }).default("pertinence"),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.number().int().min(1).max(50).default(12),
}).transform((data) => ({ ...data, tri: data.q ? data.tri : "recent" as const }));
export type SearchFilters = z.output<typeof searchSchema>;

export function parseSearchParams(params: SearchParams) {
  return searchSchema.safeParse(Object.fromEntries(SEARCH_KEYS.map((key) => [key, params[key]])));
}

/** Ordre et valeurs par défaut uniques ; aucune URL construite depuis du SQL ou du HTML. */
export function searchHref(filters: SearchFilters, overrides: Partial<Record<(typeof SEARCH_KEYS)[number], string | number | undefined>> = {}): string {
  const values = { ...filters, ...overrides };
  const query = new URLSearchParams();
  if (values.q) query.set("q", String(values.q));
  if (values.type) query.set("type", String(values.type));
  if (values.categorie) query.set("categorie", String(values.categorie));
  if (values.province) query.set("province", String(values.province));
  if (values.q && values.tri === "recent") query.set("tri", "recent");
  if (Number(values.page) > 1) query.set("page", String(values.page));
  return query.size ? `/recherche?${query}` : "/recherche";
}

export function rawSearchHref(params: SearchParams): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    for (const item of Array.isArray(value) ? value : value === undefined ? [] : [value]) query.append(key, item);
  }
  return query.size ? `/recherche?${query}` : "/recherche";
}
