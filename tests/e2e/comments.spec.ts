import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { db } from "../../src/lib/db";

test("le commentaire d’un visiteur est invisible avant modération et après masquage", async ({ page, browser }) => {
  const id = randomUUID();
  const slug = `parcours-commentaire-${id}`;
  const email = process.env["E2E_ADMIN_EMAIL"];
  const password = process.env["E2E_ADMIN_PASSWORD"];
  if (!email || !password) throw new Error("Compte de recette requis.");
  const admin = await db.user.findUniqueOrThrow({ where: { email }, select: { id: true } });
  const category = await db.category.findUniqueOrThrow({ where: { slug: "demo-recette" }, select: { id: true } });
  const body = "Les explications sur le parcours de lecture m’ont été utiles.";
  const comment = `${body} ${id.slice(0, 8)}`;
  const reader = await browser.newContext();
  try {
    await db.article.create({
      data: { id, slug, title: "Une bibliothèque de quartier ouvre le samedi", excerpt: "Le rendez-vous a été choisi avec les familles.",
        authorId: admin.id, categoryId: category.id, status: "PUBLISHED", publishedAt: new Date(),
        bodyJson: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: body }] }] }, bodyText: body },
    });
    const visitor = await reader.newPage();
    const publicPath = `/histoires/${slug}`;
    await visitor.goto(publicPath);
    const form = visitor.getByRole("form", { name: "Laisser un commentaire" });
    await form.getByLabel("Pseudonyme public").fill("Lectrice de Kananga");
    await form.getByLabel("Votre commentaire").fill(comment);
    await form.getByRole("button", { name: "Envoyer le commentaire" }).click();
    await expect(form.getByRole("status")).toContainText("après validation");
    await visitor.reload();
    await expect(visitor.getByText(comment, { exact: true })).toHaveCount(0);

    await page.goto("/connexion");
    await page.getByLabel(/email/i).fill(email);
    await page.getByLabel("Mot de passe", { exact: true }).fill(password);
    await page.getByRole("button", { name: /se connecter/i }).click();
    await expect(page).toHaveURL(/\/admin/);
    await page.goto("/admin/commentaires");
    const row = page.getByRole("listitem").filter({ has: page.getByText(comment, { exact: true }) });
    await row.getByRole("button", { name: "Approuver et publier" }).click();
    await expect(row).toHaveCount(0);

    await visitor.reload();
    await expect(visitor.getByText(comment, { exact: true })).toBeVisible();
    await page.getByRole("link", { name: "Approuvés", exact: true }).click();
    await row.getByRole("button", { name: "Masquer", exact: true }).click();
    await expect(row).toHaveCount(0);
    await visitor.reload();
    await expect(visitor.getByText(comment, { exact: true })).toHaveCount(0);
  } finally {
    await reader.close();
    await db.article.deleteMany({ where: { id } });
  }
});
