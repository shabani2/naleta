import { describe, expect, it } from "vitest";
import { adminFiltersSchema, auditFiltersSchema, changePasswordSchema, createUserSchema, passwordSchema, settingsSchema } from "@/features/admin/schemas";
import { can, isAdmin, isStaff, type SessionUser } from "@/lib/permissions";
describe("administration M6", () => {
  it.each([7, 8, 128, 129])("applique la limite du mot de passe de %i caractères", (length) => {
    const password = "a".repeat(length);
    const accepted = length >= 8 && length <= 128;
    expect(passwordSchema.safeParse(password).success).toBe(accepted);
    expect(createUserSchema.safeParse({ email: "redaction@example.org", displayName: "Rédaction", role: "EDITOR", password }).success).toBe(accepted);
    expect(changePasswordSchema.safeParse({ currentPassword: "ancien-secret", password, confirmation: password }).success).toBe(accepted);
  });
  it("refuse les secrets courts, les rôles libres et le mass assignment", () => {
    const data = { email: "admin@example.test", displayName: "Démo", role: "ADMIN", password: "secret-unique-assez-long" };
    expect(createUserSchema.safeParse(data).success).toBe(true);
    for (const extra of [{ password: "court" }, { role: "SUPERADMIN" }, { sessionVersion: 0 }]) expect(createUserSchema.safeParse({ ...data, ...extra }).success).toBe(false);
  });
  it("interdit tout droit éditorial au compte temporaire", () => {
    const user: SessionUser = { id: "id", email: "test@example.test", displayName: "Démo", role: "ADMIN", isActive: true, sessionVersion: 0, mustChangePassword: true };
    expect(isAdmin(user)).toBe(false); expect(isStaff(user)).toBe(false); expect(can(user, "media.upload")).toBe(false);
  });
  it("borne les filtres et les dates de l’audit", () => {
    expect(adminFiltersSchema.safeParse({ page: "1.5" }).success).toBe(false);
    expect(adminFiltersSchema.safeParse({ role: "ROOT" }).success).toBe(false);
    expect(auditFiltersSchema.safeParse({ from: "2026-12-03", to: "2026-12-01" }).success).toBe(false);
    expect(auditFiltersSchema.parse({ type: "VisitorComment", action: "comment.moderated" })).toMatchObject({ type: "VisitorComment", action: "comment.moderated" });
    expect(auditFiltersSchema.safeParse({ action: "';DROP" }).success).toBe(false);
  });
  it("refuse les liens dangereux et les textes légaux absents", () => {
    const data = { name: "Naleta", tagline: "Raconter le Congo", description: "Des histoires congolaises", contactEmail: "", socialLinks: [], legalNotice: "", privacyPolicy: "", legalApproved: false, version: 0 };
    expect(settingsSchema.safeParse(data).success).toBe(true);
    expect(settingsSchema.safeParse({ ...data, legalApproved: true }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...data, socialLinks: [{ label: "Test", url: "javascript:alert(1)" }] }).success).toBe(false);
  });
});
