import { performance } from "node:perf_hooks";
import { cpus, totalmem, platform } from "node:os";
import { mkdir, writeFile } from "node:fs/promises";
import { Prisma } from "@prisma/client";
import { db } from "../src/lib/db";
import { createSearchFixtures, deleteSearchFixtures } from "../tests/fixtures/search";
import { searchQuerySql } from "../src/features/search/service";
import { searchSchema } from "../src/features/search/schemas";

async function main() {
  const fixtures = await createSearchFixtures();
  try {
    const report = await db.$transaction(async (tx) => {
      await tx.$executeRaw`INSERT INTO "Article" (id, title, slug, excerpt, "bodyJson", "bodyText", "categoryId", "authorId", status, "publishedAt", "updatedAt")
        SELECT ${fixtures.category.id} || '-a-' || n, 'Démo recherche ' || CASE WHEN n % 300 = 0 THEN 'safranunique' ELSE 'bibliothèque' END, ${fixtures.category.slug} || '-a-' || n,
          'Écoles et initiatives locales de démonstration.', '{}'::jsonb, repeat('Un récit de démonstration sur les coopératives scolaires et le développement local. ', 25),
          ${fixtures.category.id}, ${fixtures.user.id}, 'PUBLISHED'::"ArticleStatus", CURRENT_TIMESTAMP - n * interval '1 minute', CURRENT_TIMESTAMP FROM generate_series(1, 3000) n`;
      await tx.$executeRaw`INSERT INTO "Portrait" (id, "fullName", slug, profession, "bioExcerpt", "bodyJson", "bodyText", "categoryId", "authorId", status, "publishedAt", "updatedAt")
        SELECT ${fixtures.category.id} || '-p-' || n, 'Démo portrait ' || CASE WHEN n % 200 = 0 THEN 'safranunique' ELSE 'coopérative' END, ${fixtures.category.slug} || '-p-' || n,
          'Ingénieure', 'Démo portrait local.', '{}'::jsonb, repeat('Une initiative de démonstration. ', 40), ${fixtures.category.id}, ${fixtures.user.id}, 'PUBLISHED'::"ArticleStatus", CURRENT_TIMESTAMP - n * interval '1 minute', CURRENT_TIMESTAMP FROM generate_series(1, 1000) n`;
      await tx.$executeRaw`INSERT INTO "Video" (id, title, slug, excerpt, "descriptionJson", "descriptionText", transcript, provider, "providerVideoId", "sourceUrl", "categoryId", "authorId", status, "publishedAt", "updatedAt")
        SELECT ${fixtures.category.id} || '-v-' || n, 'Démo vidéo ' || CASE WHEN n % 200 = 0 THEN 'safranunique' ELSE 'énergie' END, ${fixtures.category.slug} || '-v-' || n,
          'Démo reportage local.', '{}'::jsonb, 'Reportage de démonstration.', repeat('Des bibliothèques locales pour les écoles. ', 50), 'YOUTUBE'::"VideoProvider", 'dQw4w9WgXcQ', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          ${fixtures.category.id}, ${fixtures.user.id}, 'PUBLISHED'::"ArticleStatus", CURRENT_TIMESTAMP - n * interval '1 minute', CURRENT_TIMESTAMP FROM generate_series(1, 1000) n`;
      await tx.$executeRaw`ANALYZE "Article"`;
      await tx.$executeRaw`ANALYZE "Portrait"`;
      await tx.$executeRaw`ANALYZE "Video"`;
      const scenarios = [];
      for (const input of [{ q: "safranunique" }, { q: "écoles" }, { q: "" }]) {
        const sql = searchQuerySql(searchSchema.parse({ ...input, categorie: fixtures.category.slug }));
        const plan = await tx.$queryRaw(Prisma.sql`EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${sql}`);
        await tx.$queryRaw(sql);
        const times: number[] = [];
        for (let i = 0; i < 25; i += 1) {
          const start = performance.now();
          await tx.$queryRaw(sql);
          times.push(performance.now() - start);
        }
        times.sort((a, b) => a - b);
        scenarios.push({ query: input.q || "navigation sans terme", samples: times.length, p50Ms: times[12], p95Ms: times[23], plan });
      }
      return { measuredAt: new Date().toISOString(), platform: platform(), cpu: cpus()[0]?.model,
        logicalCpus: cpus().length, ramGiB: Math.round(totalmem() / 1024 ** 3), postgres: await tx.$queryRaw`SELECT version()`,
        fixtureRows: { articles: 3023, portraits: 1002, videos: 1002 }, scenarios };
    }, { timeout: 180000, maxWait: 10000 });
    await mkdir("docs/verification", { recursive: true });
    await writeFile("docs/verification/m5-search-performance.json", JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report.scenarios.map(({ query, p50Ms, p95Ms, plan }) => ({ query, p50Ms, p95Ms,
      usesGin: JSON.stringify(plan).includes("search_vector_gin") })), null, 2));
  } finally {
    await deleteSearchFixtures(fixtures);
  }
}
main().finally(() => db.$disconnect());
