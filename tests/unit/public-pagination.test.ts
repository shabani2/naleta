import { describe, expect, it } from "vitest";
import { parsePublicPage, publicPageLinks } from "@/lib/public-pagination";
import { collectSitemapEntries } from "@/lib/sitemap-entries";

describe("pagination publique", () => {
  it("refuse les valeurs ambiguës et borne les décalages", () => {
    for (const value of [undefined, ["2", "3"], "01", "0", "-1", "2.0", "1e3", "10001", "999999999999999"]) {
      expect(parsePublicPage(value)).toBe(1);
    }
    expect(parsePublicPage("2")).toBe(2);
    expect(parsePublicPage("10000")).toBe(10000);
    expect(publicPageLinks(9999, 10000)).toEqual([1, 9998, 9999, 10000]);
    expect(publicPageLinks(1, 1)).toEqual([1]);
  });
});

describe("sitemap", () => {
  it("parcourt plus de 50 contenus et avance jusqu'à la dernière page", async () => {
    const rows = Array.from({ length: 1_040 }, (_, i) => ({
      id: String(i).padStart(4, "0"), slug: `article-${i}`, updatedAt: new Date(0),
    }));
    const read = (cursor: string | undefined, take: number) =>
      Promise.resolve(rows.filter(({ id }) => cursor === undefined || id > cursor).slice(0, take));
    await expect(collectSitemapEntries(read)).resolves.toEqual(rows);
  });
});
