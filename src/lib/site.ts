import { getEnv } from "@/lib/env";
import { db } from "@/lib/db";
import type { SiteSocialLink } from "@/lib/social-networks";
import { cache } from "react";

export interface SiteIdentity {
  name: string;
  tagline: string;
  description: string;
  url: string;
  /** Email public uniquement s'il est configuré ; sinon état neutre. */
  contactEmail: string | null;
  socialLinks: SiteSocialLink[];
  legalNotice: string;
  privacyPolicy: string;
  legalApproved: boolean;
  version: number;
  mission: string;
  values: { title: string; text: string }[];
}

// Textes issus du contexte validé (docs/00-CONTEXTE-GLOBAL.md).
const MISSION =
  "Naleta Story est un média numérique éditorial et participatif : raconter autrement la République démocratique du Congo, donner la parole aux Congolaises et aux Congolais, changer le regard, valoriser les bâtisseurs et inspirer la jeunesse.";

const VALUES = [
  { title: "Authenticité", text: "Des récits vérifiés, racontés par celles et ceux qui les vivent." },
  { title: "Fierté", text: "Mettre en lumière les réussites et les bâtisseurs du Congo." },
  { title: "Appartenance", text: "Une mémoire collective ouverte aux Congolais et à la diaspora." },
  { title: "Inclusion", text: "Toutes les voix comptent, dans le respect des personnes." },
  { title: "Impact", text: "Des histoires qui inspirent et font avancer." },
] as const;

export const getSiteIdentity = cache(async (): Promise<SiteIdentity> => {
  const env = getEnv();
  const settings = await db.siteSettings.findUnique({ where: { id: "site" } });
  return {
    name: settings?.name ?? env.SITE_NAME,
    tagline: settings?.tagline ?? env.SITE_TAGLINE,
    description: settings?.description ?? MISSION,
    url: env.APP_URL,
    contactEmail: settings ? settings.contactEmail : env.PUBLIC_CONTACT_EMAIL || null,
    socialLinks: settings?.socialLinks as SiteSocialLink[] ?? [],
    legalNotice: settings?.legalNotice ?? "",
    privacyPolicy: settings?.privacyPolicy ?? "",
    legalApproved: settings?.legalApproved ?? false,
    version: settings?.version ?? 0,
    mission: MISSION,
    values: [...VALUES],
  };
});
