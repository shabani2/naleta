import { z } from "zod";

export const CONTACT_CHANNELS = {
  website: { label: "Site web", domains: [] },
  facebook: { label: "Facebook", domains: ["facebook.com", "fb.me"] },
  linkedin: { label: "LinkedIn", domains: ["linkedin.com"] },
  x: { label: "X (Twitter)", domains: ["x.com", "twitter.com"] },
  instagram: { label: "Instagram", domains: ["instagram.com"] },
  youtube: { label: "YouTube", domains: ["youtube.com", "youtu.be"] },
  tiktok: { label: "TikTok", domains: ["tiktok.com"] },
  whatsapp: { label: "WhatsApp", domains: ["wa.me", "whatsapp.com"] },
  telegram: { label: "Telegram", domains: ["t.me", "telegram.me"] },
  github: { label: "GitHub", domains: ["github.com"] },
} as const;

export type ContactChannel = keyof typeof CONTACT_CHANNELS;
export const CONTACT_CHANNEL_KEYS = Object.keys(CONTACT_CHANNELS) as ContactChannel[];
export const CONTACT_PUBLICATION_VERSION = 1;
const WEBSITE_MAX = 512;
export const CONTACT_URL_MAX = WEBSITE_MAX;

function isHttpsLink(value: string, domains: readonly string[]): boolean {
  if (!/^https:\/\//i.test(value) || /[\s\\]/u.test(value)) return false;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || !url.hostname.includes(".")) {
      return false;
    }
    return domains.length === 0 || (
      url.port === "" &&
      domains.some((domain) => url.hostname === domain || url.hostname.endsWith(`.${domain}`))
    );
  } catch {
    return false;
  }
}

function channelUrl(label: string, domains: readonly string[] = []) {
  return z.string().trim().max(WEBSITE_MAX).refine(
    (v) => isHttpsLink(v, domains),
    domains.length > 0 ? `Saisissez un lien HTTPS officiel pour ${label}.` : "Saisissez un lien complet commençant par https://.",
  ).optional();
}

const linksShape = Object.fromEntries(CONTACT_CHANNEL_KEYS.map((key) => [
  key,
  channelUrl(CONTACT_CHANNELS[key].label, CONTACT_CHANNELS[key].domains),
])) as Record<ContactChannel, ReturnType<typeof channelUrl>>;

const optionalEmail = z.string().trim().max(254).refine((v) => z.email().safeParse(v).success, "Saisissez une adresse e-mail valide.").optional();
const optionalPhone = z.string().trim().max(32).refine((v) =>
  /^\+?[\d(). \-]+$/u.test(v) && /^\+?\d{7,15}$/.test(v.replace(/[(). \-]/g, "")),
"Saisissez un numéro public de 7 à 15 chiffres, de préférence avec l’indicatif.").optional();

export const portraitContactFieldsSchema = z.strictObject({
  ...linksShape,
  email: optionalEmail,
  phone: optionalPhone,
  address: z.string().trim().min(1).max(240).optional(),
  otherLabel: z.string().trim().min(1).max(48).optional(),
  otherUrl: channelUrl("Autre lien"),
}).refine((v) => Boolean(v.otherLabel) === Boolean(v.otherUrl), {
  path: ["otherUrl"],
  message: "Renseignez à la fois le nom et l’URL de l’autre canal.",
});

export type PortraitContactFields = z.output<typeof portraitContactFieldsSchema>;
export const CONTACT_FIELD_KEYS = [...CONTACT_CHANNEL_KEYS, "email", "phone", "address", "otherLabel", "otherUrl"] as const;
export type ContactField = (typeof CONTACT_FIELD_KEYS)[number];

export const portraitContactUpdateSchema = z.strictObject({
  fields: portraitContactFieldsSchema,
  confirmedPublic: z.boolean(),
  expectedVersion: z.number().int().positive(),
});

const storedContactSchema = z.strictObject({
  fields: portraitContactFieldsSchema,
  consent: z.strictObject({
    version: z.literal(CONTACT_PUBLICATION_VERSION),
    confirmedAt: z.iso.datetime(),
  }).optional(),
});

export function readPortraitContact(value: unknown): {
  fields: PortraitContactFields; confirmedPublic: boolean;
} {
  const result = storedContactSchema.safeParse(value);
  if (!result.success) return { fields: {}, confirmedPublic: false };
  return { fields: result.data.fields, confirmedPublic: result.data.consent !== undefined };
}

export function publicPortraitContact(value: unknown): PortraitContactFields | null {
  const { fields, confirmedPublic } = readPortraitContact(value);
  return confirmedPublic && Object.values(fields).some(Boolean) ? fields : null;
}

export function portraitContactSnapshot(fields: PortraitContactFields, confirmedPublic: boolean, now: Date) {
  if (!Object.values(fields).some(Boolean)) return {};
  return {
    fields: Object.fromEntries(Object.entries(fields).filter((entry): entry is [string, string] => typeof entry[1] === "string")),
    ...(confirmedPublic ? { consent: { version: CONTACT_PUBLICATION_VERSION, confirmedAt: now.toISOString() } } : {}),
  };
}

export function publicTelephoneHref(value: string): string {
  return `tel:${value.replace(/[^+\d]/g, "")}`;
}

export function publicEmailHref(value: string): string {
  const at = value.lastIndexOf("@");
  return `mailto:${encodeURIComponent(value.slice(0, at))}@${value.slice(at + 1)}`;
}

function isReservedExampleDomain(value: string): boolean {
  const host = value.toLowerCase();
  return ["example.com", "example.org", "example.net"].some((domain) => host === domain || host.endsWith(`.${domain}`));
}

export function isExampleContactEmail(email: string): boolean {
  return isReservedExampleDomain(email.slice(email.lastIndexOf("@") + 1));
}

export function isExampleContactUrl(value: string): boolean {
  try { return isReservedExampleDomain(new URL(value).hostname); }
  catch { return false; }
}
