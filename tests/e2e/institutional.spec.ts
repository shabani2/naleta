import { expect, test } from "@playwright/test";

test("les pages institutionnelles sont reliées et la contribution conserve son propre parcours", async ({ page }) => {
  await page.goto("/a-propos");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { name: /^À propos de / })).toBeVisible();
  await expect(main.getByRole("heading", { name: "Notre mission" })).toBeVisible();
  await main.getByRole("link", { name: "Découvrir l’équipe" }).click();
  await expect(main.getByRole("heading", { name: "Notre équipe", exact: true })).toBeVisible();
  await expect(main.getByRole("link", { name: "Notre équipe", exact: true })).toHaveAttribute("aria-current", "page");
  await main.getByRole("link", { name: "Contactez-nous", exact: true }).last().click();
  await expect(main.getByRole("heading", { name: "Contactez-nous", exact: true })).toBeVisible();
  await expect(main.getByRole("heading", { name: "Signaler une correction", exact: true })).toBeVisible();
  await main.getByRole("link", { name: "Ouvrir le formulaire", exact: true }).click();
  await expect(main.getByRole("heading", { name: "Apporter mon histoire", exact: true })).toBeVisible();
});
