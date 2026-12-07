import nodemailer from "nodemailer";

import type { AppEnv } from "@/lib/env";

export type MailSettings = Pick<AppEnv,
  "APP_ENV" | "APP_URL" | "MAIL_ENABLED" | "MAIL_SMTP_HOST" | "MAIL_SMTP_PORT" |
  "MAIL_SMTP_USER" | "MAIL_SMTP_PASSWORD" | "MAIL_REPLY_TO" | "MAIL_ADMIN_TO" | "MAIL_TEST_RECIPIENT"
>;

type ContributorEvent = "received" | "needs-info" | "accepted" | "rejected";
export type ContributionMail =
  | { kind: ContributorEvent; reference: string; email: string }
  | { kind: "new-for-admin" | "assigned"; reference: string; id: string; email: string };

const contributorCopy = {
  received: ["Proposition reçue", "Merci pour votre contribution. L’équipe éditoriale de Naleta Story a bien reçu votre proposition."],
  "needs-info": ["Précisions sur votre proposition", "L’équipe a besoin de précisions pour poursuivre l’examen de votre proposition. Répondez à ce message en rappelant votre référence."],
  accepted: ["Proposition retenue", "Votre proposition a été retenue pour le travail éditorial. Cela ne signifie pas encore que votre histoire sera publiée."],
  rejected: ["Suite de votre proposition", "Après examen, l’équipe éditoriale ne donnera pas suite à votre proposition. Merci d’avoir pensé à Naleta Story."],
} as const;

export function contributionMessage(env: MailSettings, event: ContributionMail) {
  if (!env.MAIL_ENABLED || !event.email || !env.MAIL_SMTP_USER || !env.MAIL_REPLY_TO) return null;
  // Un environnement non productif ne peut jamais contacter l'adresse métier.
  const to = env.APP_ENV === "production" ? event.email : env.MAIL_TEST_RECIPIENT;
  if (!to) return null;
  let subject: string;
  let body: string;
  if ("id" in event) {
    subject = event.kind === "assigned" ? "Une contribution vous a été attribuée" : "Nouvelle proposition à examiner";
    body = `${subject}. Consultez le dossier dans l’espace éditorial :\n${new URL(`/admin/contributions/${encodeURIComponent(event.id)}`, env.APP_URL)}`;
  } else {
    [subject, body] = contributorCopy[event.kind];
  }
  return {
    from: { name: "Naleta Story", address: env.MAIL_SMTP_USER },
    to: { name: "", address: to },
    // Pas de destinataires métier supplémentaires en préproduction.
    replyTo: { name: "", address: env.APP_ENV === "production" ? env.MAIL_REPLY_TO : to },
    subject: `${env.APP_ENV === "production" ? "" : "[TEST] "}${subject} · ${event.reference}`,
    text: `Bonjour,\n\n${body}\n\nRéférence : ${event.reference}\n\nL’équipe Naleta Story`,
  };
}

export async function sendContributionMail(env: MailSettings, event: ContributionMail): Promise<void> {
  const message = contributionMessage(env, event);
  if (!message || !env.MAIL_SMTP_USER || !env.MAIL_SMTP_PASSWORD) return;
  const secure = env.MAIL_SMTP_PORT === 465;
  const transport = nodemailer.createTransport({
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
  await transport.sendMail(message);
}
