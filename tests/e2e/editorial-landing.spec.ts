import { expect, test } from "@playwright/test";

test("l’accueil explique la mission puis conduit à la contribution", async ({ page }) => {
  await page.goto("/");
  const content = page.getByRole("main");
  const hero = content.getByRole("heading", { level: 1 });
  await expect(hero).toHaveCount(1);
  await expect(hero).toContainText("Raconter la RDC");
  await content.getByRole("link", { name: "Découvrir Naleta" }).click();
  await expect(page).toHaveURL(/#mission-naleta$/);
  await expect(content.getByRole("heading", { name: "Pourquoi Naleta existe" })).toBeVisible();
  await expect(content.getByRole("heading", { name: "Le Congo, en récits" })).toBeVisible();
  await expect(content.getByRole("heading", { name: "Notre équipe" })).toBeVisible();
  await content.getByRole("link", { name: "Apporter mon histoire", exact: true }).click();
  await expect(page).toHaveURL(/\/apporter-mon-histoire$/);
});

test("l’accueil ne joue pas d’animation en mode mouvement réduit", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const title = page.getByRole("main").getByRole("heading", { level: 1 });
  await expect(title).toBeVisible();
  expect(await title.evaluate((el) => getComputedStyle(el.parentElement!).animationName)).toBe("none");
});
