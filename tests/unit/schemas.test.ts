import { describe, expect, it } from "vitest";

import {
  createArticleSchema,
  slugSchema,
  updateArticleSchema,
} from "@/features/articles/schemas";

describe("article schemas", () => {
  it("valide une création complète", () => {
    const result = createArticleSchema.safeParse({
      title: "Une histoire",
      excerpt: "Un chapô",
      categoryId: "abc",
    });
    expect(result.success).toBe(true);
  });

  it("refuse un titre vide ou trop long", () => {
    expect(createArticleSchema.safeParse({ title: "", excerpt: "x", categoryId: "a" }).success).toBe(false);
    expect(
      createArticleSchema.safeParse({ title: "x".repeat(151), excerpt: "x", categoryId: "a" }).success,
    ).toBe(false);
  });

  it("refuse un slug invalide", () => {
    expect(slugSchema.safeParse("Majuscules Interdites").success).toBe(false);
    expect(slugSchema.safeParse("valide-123").success).toBe(true);
  });

  it("exige expectedVersion pour une mise à jour", () => {
    expect(updateArticleSchema.safeParse({ title: "x" }).success).toBe(false);
    expect(updateArticleSchema.safeParse({ title: "x", expectedVersion: 1 }).success).toBe(true);
  });
});
