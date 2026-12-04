import { describe, expect, it } from "vitest";

import { can, type SessionUser } from "@/lib/permissions";

const editor: SessionUser = {
  id: "1",
  email: "redac@naleta.cd",
  displayName: "Rédacteur",
  role: "EDITOR",
  isActive: true,
  sessionVersion: 0,
};

const admin: SessionUser = { ...editor, id: "2", role: "ADMIN" };
const inactive: SessionUser = { ...editor, id: "3", isActive: false };

describe("permissions", () => {
  it("le rédacteur crée et soumet, sans publier", () => {
    expect(can(editor, "article.create")).toBe(true);
    expect(can(editor, "article.submit")).toBe(true);
    expect(can(editor, "article.publish")).toBe(false);
    expect(can(editor, "category.manage")).toBe(false);
  });

  it("l'administrateur publie et gère les catégories", () => {
    expect(can(admin, "article.publish")).toBe(true);
    expect(can(admin, "category.manage")).toBe(true);
    expect(can(admin, "media.delete")).toBe(true);
  });

  it("refuse par défaut : anonyme et désactivé", () => {
    expect(can(null, "article.create")).toBe(false);
    expect(can(inactive, "article.create")).toBe(false);
    expect(can(inactive, "article.publish")).toBe(false);
  });
});
