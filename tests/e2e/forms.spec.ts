import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";

async function login(page: Page) {
  await page.goto("/connexion");
  await page.getByLabel("Email professionnel", { exact: true }).fill(process.env["E2E_ADMIN_EMAIL"] ?? "");
  await page.getByLabel("Mot de passe", { exact: true }).fill(process.env["E2E_ADMIN_PASSWORD"] ?? "");
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

async function checkPasswordToggles(page: Page) {
  const passwordFields = page.locator('input[autocomplete="current-password"], input[autocomplete="new-password"]');
  const form = page.locator("form").filter({ has: passwordFields });
  await expect(form).toHaveCount(1);
  const inputs = form.locator('input[autocomplete="current-password"], input[autocomplete="new-password"]');
  const initialUrl = page.url();
  const count = await inputs.count();
  expect(count).toBeGreaterThan(0);
  for (let index = 0; index < count; index++) {
    const input = inputs.nth(index);
    const id = await input.getAttribute("id");
    const button = form.locator(`button[aria-controls="${id}"]`);
    await expect(button).toHaveAttribute("type", "button");
    await input.fill("isolated-visibility-test");
    await expect(input).toHaveAttribute("type", "password");
    await expect(button).toHaveAccessibleName("Afficher le mot de passe");
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(input).toHaveAttribute("type", "text");
    await expect(input).toHaveValue("isolated-visibility-test");
    await expect(button).toHaveAccessibleName("Masquer le mot de passe");
    await page.keyboard.press("Space");
    await expect(input).toHaveAttribute("type", "password");
    await expect(input).toHaveValue("isolated-visibility-test");
  }
  await expect(page).toHaveURL(initialUrl);
  // Les annonces d’accessibilité de navigation ne sont pas des erreurs de formulaire.
  await expect(form.getByRole("alert")).toHaveCount(0);
}

async function checkLayout(page: Page, route: string, info: TestInfo) {
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath(`${route.replaceAll("/", "-")}-${width}.png`), fullPage: true });
  }
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(result.violations).toEqual([]);
}

test("mots de passe masqués, affichables au clavier sans envoyer le formulaire", async ({ page }) => {
  await page.goto("/connexion");
  await checkPasswordToggles(page);
  await expect(page).toHaveURL(/\/connexion$/);
  await login(page);
  for (const route of ["/admin/utilisateurs/nouveau", "/compte/mot-de-passe"]) {
    await page.goto(route);
    await checkPasswordToggles(page);
    await expect(page).toHaveURL(new RegExp(`${route}$`));
  }
  await page.goto("/admin/utilisateurs");
  await page.getByRole("listitem").filter({ hasText: process.env["E2E_EDITOR_EMAIL"] ?? "" }).getByRole("link", { name: "Gérer le compte" }).click();
  await checkPasswordToggles(page);
});

test("formulaires lisibles et accessibles à 360, 768 et 1440 pixels", async ({ page }, info) => {
  test.setTimeout(300_000);
  await page.goto("/connexion");
  await checkLayout(page, "/connexion", info);
  await login(page);
  for (const route of ["/compte/mot-de-passe", "/admin/utilisateurs/nouveau", "/admin/parametres", "/admin/articles/nouveau", "/admin/portraits/nouveau", "/admin/videos/nouveau", "/admin/categories", "/admin/medias", "/apporter-mon-histoire", "/recherche"]) {
    await page.goto(route);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await checkLayout(page, route, info);
  }
});
