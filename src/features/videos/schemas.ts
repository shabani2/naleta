import { z } from "zod";

import { seoDescriptionSchema, seoTitleSchema, slugSchema } from "@/features/articles/schemas";
import { normalizeVideoUrl } from "./provider";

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

export const transcriptSchema = z
  .string()
  .trim()
  .max(20_000, "Transcription trop longue : 20 000 caractères maximum")
  .optional()
  .transform((v) => (v === "" ? undefined : v));

export const durationSchema = z
  .coerce
  .number()
  .int("Durée entière (secondes)")
  .positive("Durée positive (secondes)")
  .max(86_400, "Durée trop longue")
  .optional();

const sourceUrlSchema = z
  .string()
  .trim()
  .min(1, "URL de la vidéo requise")
  .max(2048, "URL trop longue")
  .refine((v) => normalizeVideoUrl(v) !== null, {
    message: "URL refusée : lien YouTube ou Vimeo uniquement",
  });

export const createVideoSchema = z.object({
  title: titleSchema,
  slug: slugSchema.optional(),
  excerpt: excerptSchema,
  sourceUrl: sourceUrlSchema,
  categoryId: z.string().min(1, "Rubrique requise"),
  descriptionJson: z.unknown().optional(),
  durationSeconds: durationSchema,
  transcript: transcriptSchema,
});

export const updateVideoSchema = z.object({
  title: titleSchema.optional(),
  slug: slugSchema.optional(),
  excerpt: excerptSchema.optional(),
  sourceUrl: sourceUrlSchema.optional(),
  categoryId: z.string().min(1).nullable().optional(),
  descriptionJson: z.unknown().optional(),
  durationSeconds: durationSchema.nullable().optional(),
  transcript: transcriptSchema.nullable().optional(),
  thumbnailMediaId: z.string().min(1).nullable().optional(),
  thumbnailAltText: z.string().max(250).optional(),
  thumbnailCredit: z.string().max(250).optional(),
  seoTitle: seoTitleSchema,
  seoDescription: seoDescriptionSchema,
  featured: z.boolean().optional(),
  expectedVersion: z.number().int().positive(),
});

export const videoFiltersSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(50).default(12),
  category: z.string().max(160).optional(),
});

export type CreateVideoInput = z.input<typeof createVideoSchema>;
export type UpdateVideoInput = z.input<typeof updateVideoSchema>;
