import { describe, expect, it, vi } from "vitest";
import { contributionMessage, sendContributionMail, type MailSettings } from "@/features/notifications/email";

const { createTransport, sendMail } = vi.hoisted(() => {
  const sendMail = vi.fn().mockResolvedValue({ accepted: ["smtp@example.test"] });
  return { createTransport: vi.fn(() => ({ sendMail, close: vi.fn() })), sendMail };
});
vi.mock("nodemailer", () => ({ default: { createTransport } }));

const production = {
  APP_ENV: "production",
  APP_URL: "https://naleta.org",
  MAIL_ENABLED: true,
  MAIL_SMTP_HOST: "smtp.hostinger.com",
  MAIL_SMTP_PORT: 465,
  MAIL_SMTP_USER: "notifications@naleta.org",
  MAIL_SMTP_PASSWORD: "unit-only",
  MAIL_ADMIN_TO: "editorial@naleta.org",
  MAIL_REPLY_TO: "editorial@naleta.org",
  MAIL_TEST_RECIPIENT: undefined,
} satisfies MailSettings;
const receipt = { kind: "received", reference: "NL-EXAMPLE1", email: "contributor@example.test" } as const;

describe("e-mails de contribution", () => {
  it("prépare une confirmation individuelle et ne crée aucun transport si désactivé", async () => {
    expect(contributionMessage(production, receipt)).toMatchObject({
      to: { address: receipt.email },
      replyTo: { address: "editorial@naleta.org" },
      subject: "Proposition reçue · NL-EXAMPLE1",
    });
    await sendContributionMail({ ...production, MAIL_ENABLED: false }, receipt);
    expect(createTransport).not.toHaveBeenCalled();
  });

  it("redirige toutes les notifications de staging et ne divulgue pas le destinataire d'origine", () => {
    const staging = { ...production, APP_ENV: "staging", MAIL_TEST_RECIPIENT: "qa@example.test" } as const;
    for (const kind of ["received", "needs-info", "accepted", "rejected"] as const) {
      const message = contributionMessage(staging, { ...receipt, kind });
      expect(message).toMatchObject({ to: { address: "qa@example.test" }, replyTo: { address: "qa@example.test" } });
      expect(message?.subject).toMatch(/^\[TEST\]/);
      expect(JSON.stringify(message)).not.toContain(receipt.email);
    }
    expect(contributionMessage({ ...staging, MAIL_TEST_RECIPIENT: undefined }, receipt)).toBeNull();
  });

  it("réserve le lien du dossier aux notifications internes", () => {
    const event = { kind: "assigned", id: "internal-123", reference: receipt.reference, email: "editor@example.test" } as const;
    expect(contributionMessage(production, event)?.text).toContain("https://naleta.org/admin/contributions/internal-123");
    expect(contributionMessage(production, { ...receipt, kind: "rejected" })?.text).not.toContain("/admin");
    expect(contributionMessage(production, { ...receipt, email: "" })).toBeNull();
  });

  it("prépare le texte éditorial et limite sa remise à la boîte de recette hors production", async () => {
    const staging = { ...production, APP_ENV: "staging", MAIL_TEST_RECIPIENT: "qa@example.test" } as const;
    const message = { ...receipt, kind: "editorial-reply", body: "Pouvez-vous préciser la période du récit ?" } as const;
    const rendered = contributionMessage(staging, message);
    expect(rendered).toMatchObject({
      to: { address: "qa@example.test" },
      subject: "[TEST] Réponse à votre proposition · NL-EXAMPLE1",
    });
    expect(rendered?.text).toContain(message.body);
    expect(rendered?.text).not.toContain("/admin/");
    expect(JSON.stringify(rendered)).not.toContain(receipt.email);
    await sendContributionMail(staging, message);
    expect(sendMail).toHaveBeenLastCalledWith(expect.objectContaining({ signal: expect.any(AbortSignal) }));
    sendMail.mockResolvedValueOnce({ accepted: [] });
    await expect(sendContributionMail(staging, message)).rejects.toThrow("Acceptation SMTP non confirmée");
  });

  it("exige TLS sur les deux ports autorisés", async () => {
    await sendContributionMail(production, receipt);
    expect(createTransport).toHaveBeenLastCalledWith(expect.objectContaining({ port: 465, secure: true }));
    expect(sendMail).toHaveBeenLastCalledWith(expect.objectContaining({ to: { name: "", address: receipt.email } }));
    await sendContributionMail({ ...production, MAIL_SMTP_PORT: 587 }, receipt);
    expect(createTransport).toHaveBeenLastCalledWith(expect.objectContaining({ port: 587, secure: false, requireTLS: true }));
  });
});
