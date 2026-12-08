import { expect, test } from "@playwright/test";

test("les catalogues proposent des titres et des filtres accessibles, sans débordement", async ({ page }) => {
  for (const [path, title, group] of [
    ["/histoires", "Histoires", "Filtrer par rubrique"],
    ["/portraits", "Portraits", "Filtrer par province"],
    ["/videos", "Vidéos", "Filtrer par rubrique"],
  ]) {
    await page.goto(path);
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { name: title, level: 1, exact: true })).toBeVisible();
    await expect(main.getByRole("group", { name: group, exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  }
});

test("la recherche du catalogue fonctionne avec Entrée et garde son état vide", async ({ page }) => {
  await page.goto("/recherche");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { name: "Rechercher un récit", level: 1 })).toBeVisible();
  const box = main.getByRole("searchbox");
  await box.fill("zzzzzintrouvable987");
  await box.press("Enter");
  await expect(page).toHaveURL(/q=zzzzzintrouvable987/);
  await expect(main.getByRole("heading", { name: "Aucun récit trouvé", exact: true })).toBeVisible();
});
