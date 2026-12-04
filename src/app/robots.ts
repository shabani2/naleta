import type { MetadataRoute } from "next";

import { getSiteIdentity } from "@/lib/site";
import { getEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  if (getEnv().APP_ENV === "staging") return { rules: { userAgent: "*", disallow: "/" } };
  const site = await getSiteIdentity();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/histoires", "/portraits", "/videos", "/apporter-mon-histoire", "/a-propos", "/contact"],
        disallow: ["/admin", "/connexion", "/api/"],
      },
    ],
    sitemap: `${site.url}/sitemap.xml`,
  };
}
