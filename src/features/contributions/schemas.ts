import { z } from "zod";

/** Version du texte de consentement affiché sur le formulaire public. */
export const CONSENT_VERSION = "v2";

export const CONTRIBUTION_STATUSES = [
  "RECEIVED",
  "IN_REVIEW",
  "NEEDS_INFO",
  "ACCEPTED",
  "REJECTED",
  "CONVERTED",
  "ARCHIVED",
] as const;

export const STATUS_LABEL: Record<string, string> = {
  RECEIVED: "Reçue",
  IN_REVIEW: "En examen",
  NEEDS_INFO: "Infos demandées",
  ACCEPTED: "Acceptée",
  REJECTED: "Rejetée",
  CONVERTED: "Convertie",
  ARCHIVED: "Archivée",
};

const nameSchema = z
  .string()
  .trim()
  .min(2, "Nom trop court. Saisissez au moins 2 caractères.")
  .max(120, "Nom trop long. Limitez-le à 120 caractères.");

const optional120 = z
  .string()
  .trim()
  .max(120, "Texte trop long. Limitez-le à 120 caractères.")
  .optional()
  .transform((v) => (v === "" ? undefined : v));

export const submitContributionSchema = z.object({
  kind: z.enum(["SELF", "OTHER"], { message: "Type absent. Choisissez le type d’histoire." }),
  submitterName: nameSchema,
  submitterEmail: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Email absent. Renseignez une adresse de contact.")
    .max(254, "Email trop long. Limitez-le à 254 caractères.")
    .email("Email invalide. Vérifiez l’adresse."),
  subjectName: optional120,
  title: z
    .string()
    .trim()
    .min(5, "Titre trop court. Saisissez au moins 5 caractères.")
    .max(150, "Titre trop long. Limitez-le à 150 caractères."),
  storyText: z
    .string()
    .trim()
    .min(100, "Récit trop court. Saisissez au moins 100 caractères.")
    .max(10_000, "Récit trop long. Limitez-le à 10 000 caractères."),
  profession: optional120,
  locationLabel: optional120,
  rightsConfirmed: z.literal(true, { message: "Accord absent. Confirmez les droits et les autorisations." }),
  consentConfirmed: z.literal(true, { message: "Consentement absent. Cochez l’accord de traitement des données." }),
  consentVersion: z.literal(CONSENT_VERSION, { message: "Consentement périmé. Rechargez le formulaire." }),
  idempotencyKey: z.string().uuid("Formulaire expiré. Rechargez la page."),
  // Honeypot anti-spam : doit rester vide (champ invisible pour humains).
  website: z.string().max(2000).optional().default(""),
}).superRefine((data, ctx) => {
  if (data.kind === "OTHER" && !data.subjectName) {
    ctx.addIssue({
      code: "custom",
      path: ["subjectName"],
      message: "Nom du sujet absent. Renseignez la personne concernée.",
    });
  }
});

export const contributionFiltersSchema = z.object({
  page: z.coerce.number().int().positive().max(1_000_000).default(1),
  pageSize: z.coerce.number().int().positive().max(50).default(20),
  status: z.enum(CONTRIBUTION_STATUSES).optional(),
  assignedTo: z.string().max(100).optional(),
  unassigned: z.boolean().optional(),
  from: z.iso.date().optional(),
  until: z.iso.date().optional(),
}).refine((data) => !data.from || !data.until || data.from <= data.until, {
  message: "Dates inversées. Corrigez la période.",
  path: ["until"],
});

export const assignContributionSchema = z.object({
  assigneeId: z.string().min(1).nullable(),
  expectedVersion: z.number().int().positive(),
});

export const noteContributionSchema = z.object({
  note: z
    .string()
    .trim()
    .min(1, "Note vide. Saisissez une note interne.")
    .max(5000, "Note trop longue. Limitez-la à 5 000 caractères."),
});

export const transitionContributionSchema = z.object({
  reason: z
    .string()
    .trim()
    .max(2000, "Motif trop long. Limitez-le à 2 000 caractères.")
    .optional()
    .transform((v) => (v === "" ? undefined : v)),
  expectedVersion: z.number().int().positive(),
});

export const convertContributionSchema = z.object({
  target: z.enum(["article", "portrait"], { message: "Type absent. Choisissez un article ou un portrait." }),
  categoryId: z.string().min(1, "Rubrique absente. Choisissez une rubrique active."),
  // Article : titre repris ou ajusté, chapô dérivé du récit si absent.
  title: z.string().trim().min(5, "Titre trop court. Saisissez au moins 5 caractères.").max(150, "Titre trop long. Limitez-le à 150 caractères.").optional(),
  excerpt: z.string().trim().max(300, "Résumé trop long. Limitez-le à 300 caractères.").optional().transform((v) => (v === "" ? undefined : v)),
  // Portrait : champs requis pour créer un brouillon valide.
  fullName: z.string().trim().min(2, "Texte trop court. Saisissez au moins 2 caractères.").max(120, "Texte trop long. Limitez-le à 120 caractères.").optional(),
  profession: z.string().trim().min(2, "Texte trop court. Saisissez au moins 2 caractères.").max(120, "Texte trop long. Limitez-le à 120 caractères.").optional(),
  bioExcerpt: z.string().trim().max(300, "Résumé trop long. Limitez-le à 300 caractères.").optional().transform((v) => (v === "" ? undefined : v)),
  expectedVersion: z.number().int().positive(),
}).superRefine((data, ctx) => {
  if (data.target === "portrait") {
    for (const field of ["fullName", "profession"] as const) {
      if (!data[field]) ctx.addIssue({ code: "custom", path: [field], message: "Champ manquant. Renseignez cette information." });
    }
  }
});

export type SubmitContributionInput = z.infer<typeof submitContributionSchema>;
export type ConvertContributionInput = z.input<typeof convertContributionSchema>;
