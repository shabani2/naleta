import { createHmac } from "node:crypto";
import { db } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { newId } from "@/lib/slug";

const WINDOW_MS = 15 * 60_000;

export async function reserveLoginAttempt(email: string, ip: string | null): Promise<string[] | null> {
  const limits = ip
    ? [{ key: ["account-origin", email, ip], max: 10 }, { key: ["origin", ip], max: 60 }]
    : [{ key: ["account-only", email], max: 10 }];
  // Une enveloppe plus large par compte protège également les origines multiples.
  limits.push({ key: ["account-total", email], max: 20 });
  const secret = getEnv().AUTH_SECRET;
  const buckets = limits.map(({ key, max }) => ({
    key: `auth:${createHmac("sha256", secret).update(JSON.stringify(key)).digest("hex")}`,
    max,
  })).sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  return db.$transaction(async (tx) => {
    for (const { key } of buckets) {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key}, 0))::text`;
    }
    const since = new Date(Date.now() - WINDOW_MS);
    const counts = await tx.loginAttempt.groupBy({
      by: ["key"],
      where: { key: { in: buckets.map(({ key }) => key) }, createdAt: { gte: since } },
      _count: { _all: true },
    });
    if (buckets.some(({ key, max }) => counts.some((count) => count.key === key && count._count._all >= max))) return null;
    const data = buckets.map(({ key }) => ({ id: newId(), key }));
    await tx.loginAttempt.createMany({ data });
    return data.map(({ id }) => id);
  });
}

/** Libère seulement cette réservation réussie, jamais les échecs concurrents. */
export async function releaseLoginAttempt(ids: string[]): Promise<void> {
  await db.loginAttempt.deleteMany({ where: { id: { in: ids } } });
}
