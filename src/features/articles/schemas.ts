import { z } from "zod";

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const slugSchema = z
  .string()
  .min(1, "Slug requis")
  .max(160, "Slug trop long : 160 caractères maximum")
  .regex(SLUG_PATTERN, "Slug invalide : lettres minuscules, chiffres et traits d'union");

export const titleSchema = z
  .string()
  .trim()
  .min(1, "Titre requis")
  .max(150, "Titre trop long : 150 caractères maximum");

export const excerptSchema = z
  .string()
  .trim()
  .min(1, "Chapô requis")
  .max(300, "Chapô trop long : 300 caractères maximum");

// Recommandations SEO 60/160 affichées dans l'UI ; limites dures plus larges.
export const seoTitleSchema = z
  .string()
  .trim()
  .max(120, "Titre SEO trop long : 120 caractères maximum")
  .optional()
  .transform((v) => (v === "" ? undefined : v));

export const seoDescriptionSchema = z
  .string()
  .trim()
  .max(300, "Description SEO trop longue : 300 caractères maximum")
  .optional()
  .transform((v) => (v === "" ? undefined : v));

export const createArticleSchema = z.object({
  title: titleSchema,
  slug: slugSchema.optional(),
  excerpt: excerptSchema,
  categoryId: z.string().min(1, "Catégorie requise"),
  bodyJson: z.unknown().optional(),
});

export const updateArticleSchema = z.object({
  title: titleSchema.optional(),
  slug: slugSchema.optional(),
  excerpt: excerptSchema.optional(),
  categoryId: z.string().min(1).optional(),
  bodyJson: z.unknown().optional(),
  coverMediaId: z.string().min(1).nullable().optional(),
  coverAltText: z.string().max(250).optional(),
  coverCredit: z.string().max(250).optional(),
  seoTitle: seoTitleSchema,
  seoDescription: seoDescriptionSchema,
  featured: z.boolean().optional(),
  expectedVersion: z.number().int().positive(),
});

export const articleFiltersSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(50).default(12),
  status: z.enum(["DRAFT", "IN_REVIEW", "PUBLISHED", "ARCHIVED"]).optional(),
  category: z.string().max(160).optional(),
});

export type CreateArticleInput = z.input<typeof createArticleSchema>;
export type UpdateArticleInput = z.input<typeof updateArticleSchema>;
