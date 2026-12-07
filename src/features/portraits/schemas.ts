import { z } from "zod";

import { slugSchema } from "@/features/articles/schemas";
import { seoDescriptionSchema, seoTitleSchema } from "@/features/articles/schemas";

/** Provinces de la RDC (filtre exact sur valeur renseignée). */
export const PROVINCES = [
  "Bas-Uele",
  "Équateur",
  "Haut-Katanga",
  "Haut-Lomami",
  "Haut-Uele",
  "Ituri",
  "Kasaï",
  "Kasaï-Central",
  "Kasaï-Oriental",
  "Kinshasa",
  "Kongo-Central",
  "Kwango",
  "Kwilu",
  "Lomami",
  "Lualaba",
  "Mai-Ndombe",
  "Maniema",
  "Mongala",
  "Nord-Kivu",
  "Nord-Ubangi",
  "Sankuru",
  "Sud-Kivu",
  "Sud-Ubangi",
  "Tanganyika",
  "Tshopo",
  "Tshuapa",
] as const;

export const fullNameSchema = z
  .string()
  .trim()
  .min(1, "Nom requis")
  .max(120, "Nom trop long : 120 caractères maximum");

export const professionSchema = z
  .string()
  .trim()
  .min(1, "Profession requise")
  .max(120, "Profession trop longue : 120 caractères maximum");

export const bioExcerptSchema = z
  .string()
  .trim()
  .min(1, "Résumé requis")
  .max(300, "Résumé trop long : 300 caractères maximum");

export const achievementsSchema = z
  .array(z.string().trim().min(1).max(200, "Réalisation trop longue : 200 caractères maximum"))
  .max(10, "10 réalisations maximum");

export const skillsSchema = z
  .array(z.string().trim().min(1).max(56, "Compétence trop longue : 56 caractères maximum"))
  .max(8, "8 compétences maximum")
  .transform((items) => Array.from(new Map(items.map((item) => [item.toLocaleLowerCase("fr"), item])).values()));

export const provinceSchema = z
  .string()
  .max(60)
  .optional()
  .transform((v) => (v === "" ? undefined : v))
  .refine((v) => v === undefined || (PROVINCES as readonly string[]).includes(v), {
    message: "Province inconnue",
  });

export const createPortraitSchema = z.object({
  fullName: fullNameSchema,
  slug: slugSchema.optional(),
  profession: professionSchema,
  locationLabel: z.string().trim().max(120).optional().transform((v) => (v === "" ? undefined : v)),
  province: provinceSchema,
  bioExcerpt: bioExcerptSchema,
  categoryId: z.string().min(1).optional().transform((v) => (v === "" ? undefined : v)),
  bodyJson: z.unknown().optional(),
  achievements: achievementsSchema.optional(),
  skills: skillsSchema.optional(),
});

export const updatePortraitSchema = z.object({
  fullName: fullNameSchema.optional(),
  slug: slugSchema.optional(),
  profession: professionSchema.optional(),
  locationLabel: z.string().trim().max(120).nullable().optional(),
  province: z
    .string()
    .max(60)
    .nullable()
    .optional()
    .refine((v) => v === undefined || v === null || (PROVINCES as readonly string[]).includes(v), {
      message: "Province inconnue",
    }),
  bioExcerpt: bioExcerptSchema.optional(),
  categoryId: z.string().min(1).nullable().optional(),
  bodyJson: z.unknown().optional(),
  achievements: achievementsSchema.optional(),
  skills: skillsSchema.optional(),
  coverMediaId: z.string().min(1).nullable().optional(),
  coverAltText: z.string().max(250).optional(),
  coverCredit: z.string().max(250).optional(),
  seoTitle: seoTitleSchema,
  seoDescription: seoDescriptionSchema,
  featured: z.boolean().optional(),
  authorizationConfirmed: z.boolean().optional(),
  expectedVersion: z.number().int().positive(),
});

export const portraitFiltersSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().transform((value) => Math.min(value, 50)).default(12),
  category: z.string().max(160).optional(),
  province: z.string().max(60).optional(),
});

export type CreatePortraitInput = z.input<typeof createPortraitSchema>;
export type UpdatePortraitInput = z.input<typeof updatePortraitSchema>;
