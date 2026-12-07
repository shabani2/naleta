import nodemailer from "nodemailer";

import type { AppEnv } from "@/lib/env";
import { resolveContributionMailRoute, type MailRoutingSettings } from "./routing";
import { renderContributionEmail } from "./email-html";
import { NALETA_EMAIL_LOGO_CID, NALETA_EMAIL_LOGO_JPEG } from "./email-logo";

export type MailSettings = MailRoutingSettings & Pick<AppEnv,
  "APP_URL" | "MAIL_SMTP_HOST" | "MAIL_SMTP_PORT" | "MAIL_SMTP_USER" | "MAIL_SMTP_PASSWORD" | "MAIL_ADMIN_TO"
>;

type ContributorEvent = "received" | "needs-info" | "accepted" | "rejected";
export type ContributionMail =
  | { kind: ContributorEvent; reference: string; email: string }
  | { kind: "editorial-reply"; reference: string; email: string; body: string }
  | { kind: "new-for-admin"; reference: string; id: string; email: string; submitterEmail: string }
  | { kind: "assigned"; reference: string; id: string; email: string };

const contributorCopy = {
  received: ["Proposition reçue", "Merci pour votre contribution. L’équipe éditoriale de Naleta Story a bien reçu votre proposition."],
  "needs-info": ["Précisions sur votre proposition", "L’équipe a besoin de précisions pour poursuivre l’examen de votre proposition. Répondez à ce message en rappelant votre référence."],
  accepted: ["Proposition retenue", "Votre proposition a été retenue pour le travail éditorial. Cela ne signifie pas encore que votre histoire sera publiée."],
  rejected: ["Suite de votre proposition", "Après examen, l’équipe éditoriale ne donnera pas suite à votre proposition. Merci d’avoir pensé à Naleta Story."],
} as const;

export function contributionMessage(env: MailSettings, event: ContributionMail) {
  const route = resolveContributionMailRoute(env, event.kind, event.email);
  if (!route || !env.MAIL_SMTP_USER) return null;
  let subject: string;
  let body: string;
  let adminUrl: string | undefined;
  if ("id" in event) {
    subject = event.kind === "assigned" ? "Une contribution vous a été attribuée" : "Nouvelle proposition à examiner";
    adminUrl = new URL(`/admin/contributions/${encodeURIComponent(event.id)}`, env.APP_URL).toString();
    const showContact = event.kind === "new-for-admin"
      && ((route.mode === "production" && route.to === env.MAIL_ADMIN_TO) || route.mode === "preview-internal");
    const contact = showContact ? `\n\nAdresse déclarée du contributeur (non vérifiée) : ${event.submitterEmail}\n\n` : " ";
    body = `${subject}.${contact}Consultez le dossier dans l’espace éditorial :`;
  } else if (event.kind === "editorial-reply") {
    subject = "Réponse à votre proposition";
    body = event.body;
  } else {
    [subject, body] = contributorCopy[event.kind];
  }
  return {
    from: { name: "Naleta Story", address: env.MAIL_SMTP_USER },
    to: { name: "", address: route.to },
    replyTo: { name: "", address: route.replyTo },
    subject: `${subject} · ${event.reference}`,
    text: `Bonjour,\n\n${body}${adminUrl ? `\n${adminUrl}` : ""}\n\nRéférence : ${event.reference}\n\nL’équipe Naleta Story`,
    html: renderContributionEmail({ subject, body, reference: event.reference, adminUrl }),
    attachments: [{
      filename: "naleta-story.jpg",
      contentType: "image/jpeg",
      contentDisposition: "inline" as const,
      cid: NALETA_EMAIL_LOGO_CID,
      content: Buffer.from(NALETA_EMAIL_LOGO_JPEG, "base64"),
    }],
  };
}

function createMailTransport(env: MailSettings) {
  if (!env.MAIL_SMTP_USER || !env.MAIL_SMTP_PASSWORD) return null;
  const secure = env.MAIL_SMTP_PORT === 465;
  return nodemailer.createTransport({
    host: env.MAIL_SMTP_HOST,
    port: env.MAIL_SMTP_PORT,
    secure,
    requireTLS: !secure,
    auth: { user: env.MAIL_SMTP_USER, pass: env.MAIL_SMTP_PASSWORD },
    connectionTimeout: 3500,
    greetingTimeout: 3500,
    socketTimeout: 5000,
    dnsTimeout: 3500,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
}

/** Journaliser uniquement les codes, jamais le message retourné par SMTP. */
export function smtpErrorKind(error: unknown): string {
  if (typeof error !== "object" || error === null) return "unknown";
  const code = "code" in error ? error.code : undefined;
  const response = "responseCode" in error ? error.responseCode : undefined;
  const known = typeof code === "string" && [
    "EAUTH", "ECONNECTION", "ECONNREFUSED", "ETIMEDOUT", "ETLS", "ESOCKET",
    "EDNS", "ENOTFOUND", "ENETUNREACH", "EENVELOPE", "EMESSAGE", "EPROTOCOL",
  ].includes(code) ? code : "unknown";
  return typeof response === "number" && Number.isInteger(response) && response >= 400 && response <= 599
    ? `${known}/${response}` : known;
}

export async function verifyMailTransport(env: MailSettings): Promise<string> {
  if (!env.MAIL_ENABLED) return "disabled";
  const transport = createMailTransport(env);
  if (!transport) return "unconfigured";
  try {
    await transport.verify();
    return "authenticated";
  } catch (error) {
    return smtpErrorKind(error);
  } finally {
    transport.close();
  }
}

export async function sendContributionMail(env: MailSettings, event: ContributionMail): Promise<void> {
  const message = contributionMessage(env, event);
  if (!message) {
    if (event.kind === "editorial-reply") throw new Error("Message indisponible");
    return;
  }
  const transport = createMailTransport(env);
  if (!transport) {
    if (event.kind === "editorial-reply") throw new Error("Transport indisponible");
    return;
  }
  try {
    const payload = event.kind === "editorial-reply" ? { ...message, signal: AbortSignal.timeout(15_000) } : message;
    const result = await transport.sendMail(payload);
    if (event.kind === "editorial-reply" && result.accepted.length !== 1) {
      throw new Error("Acceptation SMTP non confirmée");
    }
  } finally {
    transport.close();
  }
}
