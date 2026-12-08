import type { MetadataRoute } from "next";

import { db } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { getSiteIdentity } from "@/lib/site";
import { getPublicEditorialTeam } from "@/lib/editorial-team";
import { collectSitemapEntries } from "@/lib/sitemap-entries";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (getEnv().APP_ENV === "staging") return [];
  const site = await getSiteIdentity();
  const published = { status: "PUBLISHED", publishedAt: { lte: new Date() } } as const;
  const select = { id: true, slug: true, updatedAt: true } as const;
  const query = (afterId: string | undefined, take: number) => ({
    where: { ...published, ...(afterId ? { id: { gt: afterId } } : {}) },
    orderBy: { id: "asc" } as const,
    select,
    take,
  });
  const [articles, portraits, videos] = await Promise.all([
    collectSitemapEntries((afterId, take) => db.article.findMany(query(afterId, take))),
    collectSitemapEntries((afterId, take) => db.portrait.findMany(query(afterId, take))),
    collectSitemapEntries((afterId, take) => db.video.findMany(query(afterId, take))),
  ]);
  return [
    ...["/", "/histoires", "/portraits", "/videos", "/apporter-mon-histoire", "/a-propos", "/contact", ...(getPublicEditorialTeam().length ? ["/equipe"] : [])]
      .map((path) => ({ url: `${site.url}${path}` })),
    ...articles.map(({ slug, updatedAt }) => ({ url: `${site.url}/histoires/${slug}`, lastModified: updatedAt })),
    ...portraits.map(({ slug, updatedAt }) => ({ url: `${site.url}/portraits/${slug}`, lastModified: updatedAt })),
    ...videos.map(({ slug, updatedAt }) => ({ url: `${site.url}/videos/${slug}`, lastModified: updatedAt })),
  ];
}
