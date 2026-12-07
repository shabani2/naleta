import { z } from "zod";

const envSchema = z.object({
  APP_ENV: z.enum(["development", "test", "staging", "production"]).default("development"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL manquant"),
  APP_URL: z.string().url("APP_URL doit être une URL valide").default("http://localhost:3001"),
  AUTH_URL: z.string().url().optional(),
  AUTH_SECRET: z.string().min(16, "AUTH_SECRET trop court (16 caractères minimum)"),
  CONTRIBUTION_TRUST_PROXY: z.string().optional().transform((v) => v === "true"),
  AUTH_TRUST_HOST: z
    .string()
    .optional()
    .transform((v) => v === "true"),
  SITE_NAME: z.string().min(1).default("Naleta Story"),
  SITE_TAGLINE: z.string().min(1).default("Raconter la RDC telle qu'elle est vraiment"),
  PUBLIC_CONTACT_EMAIL: z.string().email().optional().or(z.literal("")),
  MAIL_ENABLED: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
  MAIL_SMTP_HOST: z.string().min(1).default("smtp.hostinger.com"),
  MAIL_SMTP_PORT: z.coerce.number().pipe(z.union([z.literal(465), z.literal(587)])).default(465),
  MAIL_SMTP_USER: z.union([z.email(), z.literal("")]).optional(),
  MAIL_SMTP_PASSWORD: z.string().optional(),
  MAIL_REPLY_TO: z.union([z.email(), z.literal("")]).optional(),
  MAIL_ADMIN_TO: z.union([z.email(), z.literal("")]).optional(),
  MAIL_RECIPIENT_OVERRIDE: z.union([z.email(), z.literal("")]).optional(),
  MAIL_CONTRIBUTOR_RECIPIENT_ALLOWLIST: z.string()
    .max(8000)
    .transform((value) => [...new Set(value.split(",").map((address) => address.trim().toLowerCase()).filter(Boolean))])
    .pipe(z.array(z.email()).max(25))
    .optional(),
  MAIL_INTERNAL_RECIPIENT_OVERRIDE: z.union([z.email(), z.literal("")]).optional(),
  STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
  S3_ENDPOINT: z.url().optional(),
  S3_REGION: z.string().default("auto"),
  S3_BUCKET: z.string().optional(),
  S3_PREFIX: z.string().regex(/^[a-z0-9][a-z0-9/_-]*\/$/).default("media/"),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  MEDIA_ROOT: z.string().default("/app/data/media"),
  MAX_IMAGE_BYTES: z.coerce.number().int().positive().default(5_242_880),
  BOOTSTRAP_ADMIN_EMAIL: z.string().email().optional().or(z.literal("")),
  BOOTSTRAP_ADMIN_PASSWORD: z.string().optional().or(z.literal("")),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
});

export type AppEnv = z.infer<typeof envSchema>;

let cached: AppEnv | null = null;

/** Variables d'environnement validées. Refuse les placeholders en production. */
export function getEnv(): AppEnv {
  if (cached) return cached;
  const raw = process.env;
  // Preserve deployed Preview settings during migration. Production never uses either name.
  const recipientOverride = raw["APP_ENV"] === "production"
    ? undefined
    : raw["MAIL_RECIPIENT_OVERRIDE"] || raw["MAIL_TEST_RECIPIENT"];
  const parsed = envSchema.safeParse({
    ...raw,
    MAIL_RECIPIENT_OVERRIDE: recipientOverride,
    MAIL_CONTRIBUTOR_RECIPIENT_ALLOWLIST: raw["APP_ENV"] === "staging" ? raw["MAIL_CONTRIBUTOR_RECIPIENT_ALLOWLIST"] : undefined,
    MAIL_INTERNAL_RECIPIENT_OVERRIDE: raw["APP_ENV"] === "staging" ? raw["MAIL_INTERNAL_RECIPIENT_OVERRIDE"] : undefined,
  });
  if (!parsed.success) {
    throw new Error(
      `Configuration invalide : ${parsed.error.issues.map((i) => `${i.path.join(".")} — ${i.message}`).join("; ")}`,
    );
  }
  if (parsed.data.STORAGE_DRIVER === "s3" && (!parsed.data.S3_ENDPOINT || !parsed.data.S3_BUCKET || !parsed.data.S3_ACCESS_KEY_ID || !parsed.data.S3_SECRET_ACCESS_KEY)) throw new Error("Configuration S3 incomplète.");
  if (parsed.data.APP_ENV === "staging" && (parsed.data.STORAGE_DRIVER !== "s3" || !parsed.data.S3_BUCKET?.endsWith("-staging") || parsed.data.S3_PREFIX !== "staging/")) throw new Error("Le staging exige un bucket distinct terminé par -staging et le préfixe staging/.");
  if (parsed.data.MAIL_ENABLED) {
    const mail = parsed.data;
    if (!mail.MAIL_SMTP_USER || !mail.MAIL_SMTP_PASSWORD || !mail.MAIL_REPLY_TO || !mail.MAIL_ADMIN_TO) {
      throw new Error("Configuration SMTP incomplète.");
    }
    if (mail.APP_ENV !== "production" && !mail.MAIL_RECIPIENT_OVERRIDE) {
      throw new Error("MAIL_RECIPIENT_OVERRIDE requis hors production.");
    }
  }
  if (parsed.data.NODE_ENV === "production") {
    for (const [key, value] of Object.entries(parsed.data)) {
      if (typeof value === "string" && value.includes("CHANGE_ME")) {
        throw new Error(`Configuration invalide : ${key} contient un placeholder`);
      }
    }
  }
  cached = parsed.data;
  return cached;
}

/** Réinitialise le cache (tests uniquement). */
export function resetEnvCache(): void {
  cached = null;
}
