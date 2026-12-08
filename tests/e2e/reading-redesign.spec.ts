import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { db } from "../../src/lib/db";

test("les détails publics gardent une lecture fluide et la vidéo attend une action", async ({ page }) => {
  const dbName = new URL(process.env["DATABASE_URL"] ?? "").pathname.slice(1);
  if (!/^naleta_test(?:_|$)/.test(dbName)) throw new Error("Base de recette isolée requise.");
  const email = process.env["E2E_ADMIN_EMAIL"];
  if (!email) throw new Error("Compte de recette requis.");
  const author = await db.user.findUniqueOrThrow({ where: { email }, select: { id: true } });
  const category = await db.category.findUniqueOrThrow({ where: { slug: "demo-recette" }, select: { id: true } });
  const articleId = randomUUID(), portraitId = randomUUID(), videoId = randomUUID();
  const words = "Les habitants se retrouvent chaque samedi dans l’atelier du quartier.";
  const doc = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: words }] }] };
  const published = { status: "PUBLISHED" as const, publishedAt: new Date(), authorId: author.id, categoryId: category.id };

  try {
    await db.article.create({ data: { ...published, id: articleId, slug: articleId, title: "Une histoire de quartier", excerpt: words, bodyJson: doc, bodyText: words } });
    await db.portrait.create({ data: { ...published, id: portraitId, slug: portraitId, fullName: "Lectrice de Kananga", profession: "Artisane", bioExcerpt: words, bodyJson: doc, bodyText: words, authorizationConfirmed: true, skills: ["Réparation"] } });
    await db.video.create({ data: { ...published, id: videoId, slug: videoId, title: "Les ateliers du samedi", excerpt: words, descriptionJson: doc, descriptionText: words, transcript: words, provider: "YOUTUBE", providerVideoId: "dQw4w9WgXcQ", sourceUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" } });
    for (const [kind, id, title] of [
      ["histoires", articleId, "Une histoire de quartier"],
      ["portraits", portraitId, "Lectrice de Kananga"],
      ["videos", videoId, "Les ateliers du samedi"],
    ]) {
      await page.goto(`/${kind}/${id}`);
      const main = page.getByRole("main");
      await expect(main.getByRole("heading", { level: 1, name: title })).toBeVisible();
      await expect(main.getByRole("region", { name: "Commentaires" })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      if (kind === "portraits") {
        await expect(main.getByRole("region", { name: "Compétences" })).toContainText("Réparation");
        await expect(main.getByRole("heading", { name: "Coordonnées publiques" })).toHaveCount(0);
      }
      if (kind === "videos") {
        await expect(main.getByRole("button", { name: /Lire la vidéo/ })).toBeVisible();
        await expect(main.getByRole("region", { name: "Transcription" })).toContainText(words);
        await expect(main.locator("iframe")).toHaveCount(0);
      }
    }
  } finally {
    await db.$transaction([db.article.deleteMany({ where: { id: articleId } }), db.portrait.deleteMany({ where: { id: portraitId } }), db.video.deleteMany({ where: { id: videoId } })]);
  }
});
