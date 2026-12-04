import { describe, expect, it } from "vitest";

import { normalizeEmail, slugify, uniqueSlug } from "@/lib/slug";

describe("slugify", () => {
  it("normalise les accents et la casse", () => {
    expect(slugify("Raconter la RDC telle qu'elle est vraiment")).toBe(
      "raconter-la-rdc-telle-qu-elle-est-vraiment",
    );
  });

  it("retire les caractères non alphanumériques", () => {
    expect(slugify("  Innovation & Culture !  ")).toBe("innovation-culture");
  });

  it("limite à 160 caractères", () => {
    expect(slugify("a".repeat(200)).length).toBeLessThanOrEqual(160);
  });
});

describe("uniqueSlug", () => {
  it("retourne la base quand elle est libre", async () => {
    await expect(uniqueSlug("Innovations", async () => false)).resolves.toBe("innovations");
  });

  it("ajoute un suffixe en cas de collision", async () => {
    const taken = new Set(["histoire", "histoire-2"]);
    await expect(uniqueSlug("Histoire", async (s) => taken.has(s))).resolves.toBe("histoire-3");
  });
});

describe("normalizeEmail", () => {
  it("insensibilise la casse et rogne les espaces", () => {
    expect(normalizeEmail("  Redac@Naleta.CD ")).toBe("redac@naleta.cd");
  });
});
