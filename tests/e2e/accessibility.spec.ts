/**
 * Accessibilité : balayage axe sur les parcours principaux (M1).
 * Exécution avec l'application démarrée : `pnpm test:e2e -- accessibility`.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const ROUTES = ["/", "/histoires", "/a-propos", "/contact", "/connexion"];

for (const route of ROUTES) {
  test(`axe : ${route} sans violation critique`, async ({ page }) => {
    await page.goto(route);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    const critical = results.violations.filter((v) => v.impact === "critical");
    expect(critical, JSON.stringify(critical, null, 2)).toEqual([]);
  });
}
