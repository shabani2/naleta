import { describe, expect, it } from "vitest";

import {
  achievementsSchema,
  bioExcerptSchema,
  createPortraitSchema,
  fullNameSchema,
  portraitFiltersSchema,
  professionSchema,
  skillsSchema,
  provinceSchema,
  updatePortraitSchema,
} from "@/features/portraits/schemas";

describe("portrait schemas", () => {
  it("valide une création complète", () => {
    const result = createPortraitSchema.safeParse({
      fullName: "Aline Mbuyi",
      profession: "Entrepreneuse",
      locationLabel: "Goma",
      province: "Nord-Kivu",
      bioExcerpt: "Fonde une coopérative solaire.",
      achievements: ["Coopérative solaire à Goma"],
    });
    expect(result.success).toBe(true);
  });

  it("refuse un nom vide ou trop long", () => {
    expect(fullNameSchema.safeParse("").success).toBe(false);
    expect(fullNameSchema.safeParse("x".repeat(121)).success).toBe(false);
    expect(fullNameSchema.safeParse("x".repeat(120)).success).toBe(true);
  });

  it("refuse une profession vide ou trop longue", () => {
    expect(professionSchema.safeParse("").success).toBe(false);
    expect(professionSchema.safeParse("x".repeat(121)).success).toBe(false);
  });

  it("refuse un résumé vide ou trop long", () => {
    expect(bioExcerptSchema.safeParse("").success).toBe(false);
    expect(bioExcerptSchema.safeParse("x".repeat(301)).success).toBe(false);
  });

  it("limite les réalisations à 10 items de 200 caractères", () => {
    expect(achievementsSchema.safeParse(Array.from({ length: 11 }, () => "ok")).success).toBe(false);
    expect(achievementsSchema.safeParse(["x".repeat(201)]).success).toBe(false);
    expect(
      achievementsSchema.safeParse(Array.from({ length: 10 }, (_, i) => `Réalisation ${i}`)).success,
    ).toBe(true);
  });

  it("refuse une province inconnue, accepte vide", () => {
    expect(provinceSchema.safeParse("Paris").success).toBe(false);
    expect(provinceSchema.safeParse("Nord-Kivu").success).toBe(true);
    expect(provinceSchema.safeParse("").success).toBe(true);
    expect(provinceSchema.safeParse(undefined).success).toBe(true);
  });

  it("exige expectedVersion pour une mise à jour", () => {
    expect(updatePortraitSchema.safeParse({ fullName: "x" }).success).toBe(false);
    expect(updatePortraitSchema.safeParse({ fullName: "x", expectedVersion: 1 }).success).toBe(true);
  });

  it("ne remplace pas les réalisations lors d’une mise à jour partielle", () => {
    const parsed = updatePortraitSchema.parse({ coverCredit: "Illustration", expectedVersion: 1 });
    expect(parsed.achievements).toBeUndefined();
    expect(updatePortraitSchema.parse({ achievements: [], expectedVersion: 1 }).achievements).toEqual([]);
  });

  it("borne la pagination des filtres publics", () => {
    const parsed = portraitFiltersSchema.safeParse({ page: "2", pageSize: "500" });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.pageSize).toBeLessThanOrEqual(50);
    }
  });
  it("limite et déduplique les compétences, sans les effacer lors d’une autre modification", () => {
    expect(skillsSchema.parse([" Lecture ", "lecture", "Numérique"])).toEqual(["lecture", "Numérique"]);
    expect(skillsSchema.safeParse(Array.from({ length: 9 }, (_, i) => `Compétence ${i}`)).success).toBe(false);
    expect(skillsSchema.safeParse(["x".repeat(57)]).success).toBe(false);
    expect(updatePortraitSchema.parse({ expectedVersion: 1 }).skills).toBeUndefined();
    expect(updatePortraitSchema.parse({ expectedVersion: 1, skills: [] }).skills).toEqual([]);
  });

});
