import { describe, expect, it } from "vitest";
import { parseSearchParams, rawSearchHref, searchHref, searchSchema } from "@/features/search/schemas";
import { contentHref, searchQuerySql } from "@/features/search/service";

describe("recherche : validation et URL", () => {
  it("normalise les espaces, les paramètres et le tri sans requête", () => {
    const parsed = searchSchema.parse({ q: "  énergie   solaire  ", page: "2" });
    expect(parsed.q).toBe("énergie solaire");
    expect(searchHref(parsed)).toBe("/recherche?q=%C3%A9nergie+solaire&page=2");
    expect(searchHref(searchSchema.parse({ tri: "pertinence" }))).toBe("/recherche");
    expect(searchSchema.parse({}).tri).toBe("recent");
  });
  it.each([{ q: "a" }, { q: "a".repeat(101) }, { type: "contribution" }, { province: "Mars" }, { page: "Infinity" }, { page: "-1" }, { page: "1.5" }, { categorie: "../prive" }, { tri: "SQL" }, { pageSize: 51 }])("refuse les filtres invalides : %j", (value) => {
    expect(searchSchema.safeParse(value).success).toBe(false);
  });
  it("refuse les valeurs répétées et ignore les clés inconnues lors de la normalisation", () => {
    expect(parseSearchParams({ q: ["deux", "termes"] }).success).toBe(false);
    expect(parseSearchParams({ q: "école", secret: "rien" }).success).toBe(true);
    expect(rawSearchHref({ q: ["deux", "termes"] })).toBe("/recherche?q=deux&q=termes");
  });
  it("supprime un filtre et remet la pagination à un", () => {
    const parsed = searchSchema.parse({ q: "solaire", categorie: "innovations", province: "Équateur", type: "portrait", page: 3 });
    expect(searchHref(parsed, { province: undefined, page: 1 })).toBe("/recherche?q=solaire&type=portrait&categorie=innovations");
  });
  it("garde SQL et XSS dans des paramètres liés", () => {
    const payload = `'); DROP TABLE "Article"; -- <script>alert(1)</script>`;
    const sql = searchQuerySql(searchSchema.parse({ q: payload }));
    expect(sql.sql).not.toContain(payload);
    expect(sql.values).toContain(payload);
    expect(sql.sql).not.toContain('FROM "Contribution"');
    expect(sql.sql).not.toContain('FROM "User"');
  });
  it("construit uniquement les routes publiques autorisées", () => {
    expect(contentHref({ type: "portrait", slug: "aline" })).toBe("/portraits/aline");
    expect(contentHref({ type: "video", slug: "../brouillon" })).toBe("/videos/..%2Fbrouillon");
  });
});
