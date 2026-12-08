import { expect, test } from "@playwright/test";

test("une lectrice change de langue sans quitter sa page", async ({ page }) => {
  await page.goto("/a-propos");
  const header = page.getByRole("banner");
  await header.locator("summary").filter({ hasText: "FR" }).click();
  await header.getByRole("button", { name: "English", exact: true }).click();
  await expect(header.locator("summary").filter({ hasText: "EN" })).toBeVisible();
  await expect(page).toHaveURL(/\/a-propos$/);
  await page.reload();
  await expect(header.locator("summary").filter({ hasText: "EN" })).toBeVisible();
  await header.locator("summary").filter({ hasText: "EN" }).click();
  await header.getByRole("button", { name: "Kiswahili", exact: true }).click();
  await expect(header.locator("summary").filter({ hasText: "SW" })).toBeVisible();
});
