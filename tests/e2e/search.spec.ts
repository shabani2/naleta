import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { db } from "../../src/lib/db";
import { createSearchFixtures, deleteSearchFixtures, type SearchFixtures } from "../fixtures/search";

// Les fixtures restent dans la base de recette isolée ; aucune donnée publique réelle.
let fixtures: SearchFixtures;
test.beforeAll(async () => { fixtures = await createSearchFixtures(); });
test.afterAll(async () => { if (fixtures) await deleteSearchFixtures(fixtures); await db.$disconnect(); });
const url = (extra = "") => `/recherche?categorie=${fixtures.category.slug}${extra}`;

test("recherche unifiée : accents, filtres URL, pagination, retrait et confidentialité", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(url("&q=ecoles"));
  await expect(page.getByRole("heading", { name: fixtures.article.title, exact: true })).toBeVisible();
  expect(await page.content()).not.toContain(fixtures.user.email);
  expect(await page.content()).not.toContain("xylophoneconfidentiel");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await page.getByRole("link", { name: /Retirer le filtre Recherche/ }).click();
  await expect(page).toHaveURL(new RegExp(`/recherche\\?categorie=${fixtures.category.slug}$`));
  await expect(page.getByRole("status").filter({ hasText: /résultats/ })).toContainText("21 résultats");
  const first = await page.locator('ul[aria-label="Résultats de recherche"] > li a').evaluateAll((nodes) => nodes.map((node) => node.getAttribute("href")));
  await page.getByRole("link", { name: "Afficher les résultats suivants" }).click();
  await expect(page).toHaveURL(/page=2/);
  const second = await page.locator('ul[aria-label="Résultats de recherche"] > li a').evaluateAll((nodes) => nodes.map((node) => node.getAttribute("href")));
  expect(new Set([...first, ...second]).size).toBe(21);
  await page.goto(url("&q=ingenieures&type=portrait&province=%C3%89quateur"));
  await expect(page.getByRole("heading", { name: fixtures.portrait.fullName, exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: fixtures.unlocated.fullName, exact: true })).toHaveCount(0);
  await page.goto(url("&q=bibliotheques&type=video"));
  await expect(page.getByRole("heading", { name: fixtures.video.title, exact: true })).toBeVisible();
  await db.video.update({ where: { id: fixtures.video.id }, data: { status: "ARCHIVED" } });
  await page.reload(); await expect(page.getByRole("heading", { name: "Aucun récit trouvé", exact: true })).toBeVisible();
  await db.video.update({ where: { id: fixtures.video.id }, data: { status: "PUBLISHED" } });
  await page.reload(); await expect(page.getByRole("heading", { name: fixtures.video.title, exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test("Une lectrice ouvre la recherche depuis la navigation, puis lance Bibliothèques avec Entrée", async ({ page }) => {
  await page.goto("/");
  const header = page.getByRole("banner");
  const navigation = page.viewportSize()!.width < 1280
    ? header.getByRole("button", { name: "Ouvrir le menu", exact: true })
    : header.getByRole("navigation", { name: "Navigation principale", exact: true });
  const trigger = header.getByRole("button", { name: "Ouvrir la recherche", exact: true });
  const input = header.getByRole("searchbox", { name: "Rechercher dans la bibliothèque" });
  await expect(navigation).toBeVisible();
  await expect(input).toBeHidden();
  await trigger.focus();
  await trigger.press("Enter");
  await expect(input).toBeFocused();
  await expect(navigation).toBeHidden();
  await expect(trigger).toBeHidden();
  await expect(header.getByRole("search", { name: "Recherche dans la navigation" }).locator("button[type=submit]")).toHaveCount(0);
  await input.fill(" bibliotheques ");
  await input.press("Enter");
  await expect(page).toHaveURL(/\/recherche\?q=bibliotheques$/);
  await expect(page.getByRole("heading", { name: fixtures.video.title, exact: true })).toBeVisible();
  await expect(input).toBeHidden();
  await expect(trigger).toBeVisible();
  await expect(navigation).toBeVisible();
  const resultQuery = page.getByRole("main").getByRole("searchbox");
  await resultQuery.fill("ecoles");
  await resultQuery.press("Enter");
  await expect(page.getByRole("heading", { name: fixtures.article.title, exact: true })).toBeVisible();
});

test("Un lecteur annule sa recherche incomplète et retrouve la loupe au clavier", async ({ page }) => {
  await page.goto("/portraits");
  const header = page.getByRole("banner");
  const trigger = header.getByRole("button", { name: "Ouvrir la recherche", exact: true });
  const input = header.getByRole("searchbox", { name: "Rechercher dans la bibliothèque" });
  await trigger.click();
  await input.fill("  ");
  await input.press("Enter");
  await expect(header.getByRole("alert")).toHaveText("Saisissez au moins deux caractères.");
  await expect(page).toHaveURL(/\/portraits$/);
  await input.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(input).toBeHidden();
  await trigger.click();
  await header.getByRole("button", { name: "Fermer la recherche", exact: true }).click();
  await expect(trigger).toBeFocused();
});

test("filtres accessibles : type, rubrique et province", async ({ page }) => {
  await page.goto("/recherche");
  const mobile = page.viewportSize()!.width < 1024;
  if (mobile) await page.getByRole("button", { name: "Filtrer les résultats", exact: true }).click();
  const form = mobile ? page.getByRole("form", { name: "Filtrer la recherche", exact: true }) : page.getByRole("form", { name: "Rechercher dans les récits", exact: true });
  await form.getByRole("combobox", { name: "Type de contenu", exact: true }).click();
  await page.getByRole("option", { name: "Portraits", exact: true }).click();
  await form.getByRole("combobox", { name: "Rubrique", exact: true }).click();
  await page.getByRole("option", { name: fixtures.category.name, exact: true }).click();
  await form.getByRole("combobox", { name: "Province des portraits", exact: true }).click();
  await page.getByRole("option", { name: "Équateur", exact: true }).click();
  await form.getByRole("button", { name: "Appliquer les filtres", exact: true }).click();
  await expect(page.getByRole("heading", { name: fixtures.portrait.fullName, exact: true })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: /résultat/ })).toContainText("1 résultat");
  await page.getByRole("link", { name: "Retirer le filtre Équateur", exact: true }).click();
  await expect(page.getByRole("heading", { name: fixtures.unlocated.fullName, exact: true })).toBeVisible();
});

test("états vide/erreur, normalisation et captures 360/768/1440", async ({ page }, testInfo) => {
  await page.goto(`/recherche?q=soleil&type=contribution&page=-2`);
  await expect(page.getByRole("alert").filter({ hasText: "Filtres invalides" })).toBeVisible();
  await page.goto(url("&q=termesansresultat"));
  await expect(page.getByRole("heading", { name: "Aucun récit trouvé", exact: true })).toBeVisible();
  await page.goto(`/recherche?page=1&q=%20ecoles%20&categorie=${fixtures.category.slug}&inconnu=retirer`);
  await expect(page).toHaveURL(new RegExp(`/recherche\\?q=ecoles&categorie=${fixtures.category.slug}$`));
  await expect(page.getByRole("heading", { name: fixtures.article.title, exact: true })).toBeVisible();
  await page.goto(url());
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 }); await page.evaluate(() => scrollTo(0, 0));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`recherche-${width}.png`), fullPage: true });
  }
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(results.violations).toEqual([]);
  await page.goto('/recherche?q=%3Cscript%3Ealert(1)%3C%2Fscript%3E');
  expect(await page.locator('script:not([src])').allTextContents()).not.toContain("alert(1)");
});

test("contenus associés : liens explicites avant la rubrique et retrait immédiat", async ({ page }) => {
  await page.goto(`/histoires/${fixtures.article.slug}`);
  const related = page.getByRole("complementary", { name: "Poursuivre la lecture", exact: true });
  await expect(related.getByRole("listitem")).toHaveCount(4);
  await expect(related.getByRole("link").first()).toHaveAttribute("href", `/videos/${fixtures.explicit.slug}`);
  await db.video.update({ where: { id: fixtures.explicit.id }, data: { status: "ARCHIVED" } });
  await page.reload(); await expect(related.getByRole("link", { name: new RegExp(fixtures.explicit.title) })).toHaveCount(0);
  await db.video.update({ where: { id: fixtures.explicit.id }, data: { status: "PUBLISHED" } });
});
