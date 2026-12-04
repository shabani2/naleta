import type { MetadataRoute } from "next";

import { listPublic } from "@/features/articles/service";
import { listPublicPortraits } from "@/features/portraits/service";
import { listPublicVideos } from "@/features/videos/service";
import { getSiteIdentity } from "@/lib/site";
import { getEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (getEnv().APP_ENV === "staging") return [];
  const site = await getSiteIdentity();
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [
    { url: `${site.url}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${site.url}/histoires`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${site.url}/portraits`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${site.url}/videos`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${site.url}/apporter-mon-histoire`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${site.url}/a-propos`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${site.url}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
  ];
  const published = await listPublic({ page: 1, pageSize: 50 }).catch(() => ({ items: [] as { slug: string; updatedAt: Date }[] }));
  for (const article of published.items) {
    entries.push({
      url: `${site.url}/histoires/${article.slug}`,
      lastModified: article.updatedAt,
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }
  const portraits = await listPublicPortraits({ page: 1, pageSize: 50 }).catch(() => ({
    items: [] as { slug: string; updatedAt: Date }[],
  }));
  for (const portrait of portraits.items) {
    entries.push({
      url: `${site.url}/portraits/${portrait.slug}`,
      lastModified: portrait.updatedAt,
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }
  const videos = await listPublicVideos({ page: 1, pageSize: 50 }).catch(() => ({
    items: [] as { slug: string; updatedAt: Date }[],
  }));
  for (const video of videos.items) {
    entries.push({
      url: `${site.url}/videos/${video.slug}`,
      lastModified: video.updatedAt,
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }
  return entries;
}
