import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import { dirname, join } from "node:path";
import sharp from "sharp";
import { db } from "../../src/lib/db";

/** Jeux de démonstration réservés à une base de test explicite. */
export async function createSearchFixtures() {
  const url = new URL(process.env["DATABASE_URL"] ?? "");
  if (!/^naleta_test(?:_|$)/.test(url.pathname.slice(1))) throw new Error("Fixtures M5 réservées à naleta_test.");
  const suffix = randomUUID();
  const user = await db.user.create({ data: { id: randomUUID(), email: `m5-${suffix}@example.test`, displayName: "Démo M5", passwordHash: "unused", role: "ADMIN" } });
  const category = await db.category.create({ data: { id: randomUUID(), name: "Démo recherche M5", slug: `demo-m5-${suffix}`, isActive: true } });
  const other = await db.category.create({ data: { id: randomUUID(), name: "Démo autre rubrique", slug: `autre-m5-${suffix}`, isActive: true } });
  const now = new Date(Date.now() - 60000);
  const body = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Un récit de démonstration sur les écoles et les coopératives." }] }] };
  const media = await db.mediaAsset.create({ data: { id: randomUUID(), storageKey: `test/m5-${suffix}.png`, mimeType: "image/png", byteSize: 10, altText: "Image de démonstration M5", uploaderId: user.id } });
  const mediaPath = join(process.env["MEDIA_ROOT"] ?? "./data/test-media", media.storageKey);
  await mkdir(dirname(mediaPath), { recursive: true });
  await writeFile(mediaPath, await sharp({ create: { width: 32, height: 24, channels: 3, background: "#0759c7" } }).png().toBuffer());
  const base = { categoryId: category.id, authorId: user.id, status: "PUBLISHED" as const, publishedAt: now };
  const article = await db.article.create({ data: { ...base, id: randomUUID(), title: "Démo M5 écoles et coopératives", slug: `ecoles-${suffix}`, excerpt: "Un récit sur l’énergie solaire.", bodyJson: body, bodyText: "Bambou. Des initiatives pour les élèves. <script>alert(1)</script>", coverMediaId: media.id } });
  const portrait = await db.portrait.create({ data: { ...base, id: randomUUID(), fullName: "Démo M5 Aline", slug: `aline-${suffix}`, profession: "Ingénieure", province: "Équateur", bioExcerpt: "Un portrait de démonstration.", bodyJson: body, bodyText: "Bambou et coopératives locales.", authorizationConfirmed: true } });
  const unlocated = await db.portrait.create({ data: { ...base, id: randomUUID(), fullName: "Démo M5 sans localisation", slug: `sans-province-${suffix}`, profession: "Artisane", bioExcerpt: "Un portrait de démonstration sans province.", bodyJson: body, bodyText: "Bambou." } });
  const video = await db.video.create({ data: { ...base, id: randomUUID(), title: "Démo M5 reportage", slug: `reportage-${suffix}`, excerpt: "Un reportage de démonstration.", descriptionJson: body, descriptionText: "Bambou et coopération.", transcript: "Des bibliothèques mobiles parcourent le pays.", provider: "YOUTUBE", providerVideoId: "dQw4w9WgXcQ", sourceUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" } });
  const explicit = await db.video.create({ data: { ...base, categoryId: other.id, id: randomUUID(), title: "Démo M5 lien éditorial", slug: `lien-${suffix}`, excerpt: "Une vidéo liée explicitement dans une autre rubrique.", descriptionJson: body, descriptionText: "Bambou.", provider: "VIMEO", providerVideoId: "123456789", sourceUrl: "https://vimeo.com/123456789", publishedAt: new Date(now.getTime() - 86400000) } });
  await db.videoArticle.create({ data: { videoId: explicit.id, articleId: article.id } });
  const hidden = await Promise.all((["DRAFT", "IN_REVIEW", "ARCHIVED", "FUTURE", "NO_DATE"] as const).map((state) => db.article.create({ data: { ...base, id: randomUUID(), title: `Démo M5 privé ${state}`, slug: `prive-${state.toLowerCase()}-${suffix}`, excerpt: "Sentinelle privée xylophoneconfidentiel.", bodyJson: body, bodyText: "Bambou xylophoneconfidentiel.", status: state === "FUTURE" || state === "NO_DATE" ? "PUBLISHED" : state, publishedAt: state === "FUTURE" ? new Date(Date.now() + 86400000) : state === "NO_DATE" ? null : now } })));
  await db.articlePortrait.create({ data: { articleId: hidden[0].id, portraitId: portrait.id } });
  await db.contribution.create({ data: { id: randomUUID(), publicReference: `TEST-${suffix}`, kind: "SELF", submitterName: "Démo identité privée", submitterEmail: "xylophoneconfidentiel@example.test", title: "xylophoneconfidentiel", storyText: "xylophoneconfidentiel", consentAt: now, consentVersion: "v2", rightsConfirmed: true, assignedToId: user.id } });
  const pages = await Promise.all(Array.from({ length: 17 }, (_, index) => db.article.create({ data: { ...base, id: randomUUID(), title: `Démo M5 pagination ${String(index).padStart(2, "0")}`, slug: `pagination-${index}-${suffix}`, excerpt: "Une publication pour éprouver la pagination.", bodyJson: body, bodyText: "Bambou." } })));
  return { user, category, other, article, portrait, unlocated, video, explicit, hidden, pages, mediaPath };
}
export type SearchFixtures = Awaited<ReturnType<typeof createSearchFixtures>>;
export async function deleteSearchFixtures(fixtures: SearchFixtures) {
  const authorId = fixtures.user.id;
  await db.contribution.deleteMany({ where: { assignedToId: authorId } });
  await db.video.deleteMany({ where: { authorId } });
  await db.portrait.deleteMany({ where: { authorId } });
  await db.article.deleteMany({ where: { authorId } });
  await db.mediaAsset.deleteMany({ where: { uploaderId: authorId } });
  await db.category.deleteMany({ where: { id: { in: [fixtures.category.id, fixtures.other.id] } } });
  await db.user.delete({ where: { id: authorId } });
  await unlink(fixtures.mediaPath);
}
