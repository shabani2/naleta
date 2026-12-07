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
  MAIL_RECIPIENT_OVERRIDE: undefined,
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
    const staging = { ...production, APP_ENV: "staging", MAIL_RECIPIENT_OVERRIDE: "qa@example.test" } as const;
    for (const kind of ["received", "needs-info", "accepted", "rejected"] as const) {
      const message = contributionMessage(staging, { ...receipt, kind });
      expect(message).toMatchObject({ to: { address: "qa@example.test" }, replyTo: { address: "qa@example.test" } });
      expect(message?.subject).toMatch(/^\[TEST\]/);
      expect(JSON.stringify(message)).not.toContain(receipt.email);
    }
    expect(contributionMessage({ ...staging, MAIL_RECIPIENT_OVERRIDE: undefined }, receipt)).toBeNull();
  });

  it("livre la réponse au contributeur en production même si une redirection est fournie", () => {
    const event = { ...receipt, kind: "editorial-reply", body: "Merci pour les précisions." } as const;
    const message = contributionMessage({ ...production, MAIL_RECIPIENT_OVERRIDE: "qa@example.test" }, event);
    expect(message).toMatchObject({ to: { address: receipt.email }, from: { address: production.MAIL_SMTP_USER } });
    expect(message?.subject).not.toContain("[TEST]");
  });

  it("réserve le lien du dossier aux notifications internes", () => {
    const event = { kind: "assigned", id: "internal-123", reference: receipt.reference, email: "editor@example.test" } as const;
    expect(contributionMessage(production, event)?.text).toContain("https://naleta.org/admin/contributions/internal-123");
    expect(contributionMessage(production, { ...receipt, kind: "rejected" })?.text).not.toContain("/admin");
    expect(contributionMessage(production, { ...receipt, email: "" })).toBeNull();
  });

  it("prépare le texte éditorial et limite sa remise à la boîte de recette hors production", async () => {
    const staging = { ...production, APP_ENV: "staging", MAIL_RECIPIENT_OVERRIDE: "qa@example.test" } as const;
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

  it("compose un courriel HTML et texte avec le logo officiel embarqué sans ressource distante", () => {
    const message = contributionMessage(production, receipt);
    expect(message?.text).toContain("Merci pour votre contribution");
    expect(message?.html).toContain('<html lang="fr">');
    expect(message?.html).toContain("Naleta Story");
    expect(message?.html).toContain("APPORTER MON HISTOIRE");
    expect(message?.html).toContain("Proposition reçue");
    expect(message?.html).toContain('src="cid:naleta-story-logo@brand.naleta"');
    expect(message?.html).not.toMatch(/<img[^>]+src="https?:/i);
    expect(message?.attachments).toHaveLength(1);
    expect(message?.attachments[0]).toMatchObject({
      contentType: "image/jpeg", contentDisposition: "inline", cid: "naleta-story-logo@brand.naleta",
    });
    expect(message?.attachments[0]?.content.subarray(0, 3)).toEqual(Buffer.from([255, 216, 255]));
  });

  it("échappe les caractères éditoriaux et réserve le bouton du dossier aux messages internes", () => {
    const staging = { ...production, APP_ENV: "staging", MAIL_RECIPIENT_OVERRIDE: "qa@example.test" } as const;
    const event = { ...receipt, kind: "editorial-reply", body: "Le titre <à confirmer> & l’heure.\nPouvez-vous préciser ?", reference: "NL-<ABC>" } as const;
    const visitor = contributionMessage(staging, event);
    expect(visitor?.html).toContain("Le titre &lt;à confirmer&gt; &amp; l’heure.<br>Pouvez-vous préciser ?");
    expect(visitor?.html).toContain("NL-&lt;ABC&gt;");
    expect(visitor?.html).toContain("Ce message n’a pas été envoyé au contributeur");
    expect(visitor?.html).not.toContain(receipt.email);
    expect(visitor?.html).not.toContain("Ouvrir le dossier éditorial");
    expect(visitor?.text).toContain(event.body);
    expect(visitor?.to.address).toBe("qa@example.test");
    expect(visitor?.replyTo.address).toBe("qa@example.test");
    const internal = contributionMessage(production, { kind: "assigned", id: "internal-123", reference: receipt.reference, email: "editor@example.test" });
    expect(internal?.html).toContain('href="https://naleta.org/admin/contributions/internal-123"');
    expect(internal?.html).toContain("Ouvrir le dossier éditorial");
  });

  it("exige TLS sur les deux ports autorisés", async () => {
    await sendContributionMail(production, receipt);
    expect(createTransport).toHaveBeenLastCalledWith(expect.objectContaining({ port: 465, secure: true }));
    expect(sendMail).toHaveBeenLastCalledWith(expect.objectContaining({ to: { name: "", address: receipt.email } }));
    await sendContributionMail({ ...production, MAIL_SMTP_PORT: 587 }, receipt);
    expect(createTransport).toHaveBeenLastCalledWith(expect.objectContaining({ port: 587, secure: false, requireTLS: true }));
  });
});
