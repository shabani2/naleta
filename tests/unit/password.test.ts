import { describe, expect, it } from "vitest";

import { hashPassword, verifyPassword } from "@/lib/password";

describe("password scrypt", () => {
  it("hache et vérifie un mot de passe", async () => {
    const hash = await hashPassword("Mot-de-passe-solide-123");
    expect(hash).not.toContain("Mot-de-passe-solide-123");
    await expect(verifyPassword("Mot-de-passe-solide-123", hash)).resolves.toBe(true);
  });

  it("refuse un mot de passe incorrect", async () => {
    const hash = await hashPassword("Mot-de-passe-solide-123");
    await expect(verifyPassword("mauvais-mot-de-passe", hash)).resolves.toBe(false);
  });

  it("refuse un format inconnu", async () => {
    await expect(verifyPassword("quoi", "bcrypt$2b$...")).resolves.toBe(false);
  });
});
