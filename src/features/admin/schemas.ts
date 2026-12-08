import { z } from "zod";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/password-policy";

export const passwordSchema = z.string()
  .min(PASSWORD_MIN_LENGTH, "Mot de passe trop court. Utilisez au moins 8 caractères.")
  .max(PASSWORD_MAX_LENGTH, "Mot de passe trop long. Utilisez 128 caractères maximum.");
export const createUserSchema = z.object({
  email: z.email().max(254).transform((v) => v.trim().toLowerCase()),
  displayName: z.string().trim().min(2).max(120),
  role: z.enum(["ADMIN", "EDITOR"]),
  password: passwordSchema,
}).strict();
export const updateUserSchema = z.object({
  displayName: z.string().trim().min(2).max(120),
  role: z.enum(["ADMIN", "EDITOR"]),
  isActive: z.boolean(),
  sessionVersion: z.number().int().nonnegative(),
}).strict();
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(512),
  password: passwordSchema,
  confirmation: z.string(),
}).strict().refine((v) => v.password === v.confirmation, { message: "Confirmation différente", path: ["confirmation"] });
const httpsUrl = z.url().max(500).refine((v) => {
  const url = new URL(v);
  return url.protocol === "https:" && !url.username && !url.password;
});
export const settingsSchema = z.object({
  name: z.string().trim().min(2).max(80),
  tagline: z.string().trim().min(2).max(150),
  description: z.string().trim().min(10).max(500),
  contactEmail: z.union([z.email().max(254), z.literal("")]),
  socialLinks: z.array(z.object({ label: z.string().trim().min(2).max(40), url: httpsUrl }).strict()).max(5),
  legalNotice: z.string().trim().max(20000),
  privacyPolicy: z.string().trim().max(20000),
  legalApproved: z.boolean(),
  version: z.number().int().nonnegative(),
}).strict().refine((v) => !v.legalApproved || (v.legalNotice.length >= 50 && v.privacyPolicy.length >= 50), {
  message: "Renseignez les deux textes avant leur publication", path: ["legalApproved"],
});
export const adminFiltersSchema = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  q: z.string().trim().max(100).default(""),
  role: z.enum(["", "ADMIN", "EDITOR"]).default(""),
  active: z.enum(["", "true", "false"]).default(""),
});
export const auditFiltersSchema = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  action: z.string().regex(/^[a-z_.]*$/).max(80).default(""),
  type: z.enum(["", "User", "SiteSettings", "Article", "Portrait", "Video", "Category", "MediaAsset", "Contribution", "VisitorComment"]).default(""),
  from: z.union([z.iso.date(), z.literal("")]).default(""),
  to: z.union([z.iso.date(), z.literal("")]).default(""),
}).refine((v) => !v.from || !v.to || v.from <= v.to);
