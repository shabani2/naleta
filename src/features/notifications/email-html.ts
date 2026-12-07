import { NALETA_EMAIL_LOGO_CID } from "./email-logo";

interface EmailContent {
  subject: string;
  body: string;
  reference: string;
  isTest: boolean;
  adminUrl?: string;
}

function escapeHtml(value: string): string {
  const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return value.replace(/[&<>"']/g, (character) => entities[character] ?? character);
}

export function renderContributionEmail({ subject, body, reference, isTest, adminUrl }: EmailContent): string {
  const heading = escapeHtml(subject);
  const safeReference = escapeHtml(reference);
  const safeBody = escapeHtml(body).replace(/\r\n|\r|\n/g, "<br>");
  const safeAdminUrl = adminUrl && /^https?:\/\//i.test(adminUrl) ? escapeHtml(adminUrl) : undefined;
  const testBanner = isTest ? `<tr><td bgcolor="#fff1d6" style="padding:12px 24px;color:#643c07;font-size:13px;line-height:1.5;"><strong>Recette</strong> · Message de préproduction destiné à une boîte de recette autorisée.</td></tr>` : "";
  const action = safeAdminUrl ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 0;"><tr>
<td bgcolor="#0759c7" style="border-radius:7px;"><a href="${safeAdminUrl}" style="display:inline-block;padding:12px 18px;font-size:15px;line-height:1.4;font-weight:700;color:#ffffff;text-decoration:none;">Ouvrir le dossier éditorial</a></td></tr></table>` : "";
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${heading} · Naleta Story</title></head>
<body style="margin:0;padding:0;background-color:#f6f8fc;color:#101b2d;font-family:Arial,Helvetica,sans-serif;-webkit-text-size-adjust:100%;text-size-adjust:100%;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f6f8fc"><tr><td align="center" style="padding:24px 12px;">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="max-width:600px;border:1px solid #dce3ec;border-radius:10px;">
<tr><td bgcolor="#0e1f3c" align="center" style="padding:0;border-radius:9px 9px 0 0;color:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:24px;font-weight:700;">
<img src="cid:${NALETA_EMAIL_LOGO_CID}" width="600" height="211" alt="Naleta Story" style="display:block;width:100%;max-width:600px;height:auto;border:0;border-radius:9px 9px 0 0;color:#ffffff;">
</td></tr>
${testBanner}
<tr><td style="padding:27px 24px 26px;">
<p style="margin:0 0 8px;color:#0759c7;font-size:12px;line-height:1.5;letter-spacing:.08em;font-weight:700;">APPORTER MON HISTOIRE</p>
<h1 style="margin:0 0 22px;color:#101b2d;font-size:28px;line-height:1.2;">${heading}</h1>
<p style="margin:0 0 10px;font-size:16px;line-height:1.65;">Bonjour,</p>
<p style="margin:0;color:#101b2d;font-size:16px;line-height:1.65;overflow-wrap:anywhere;">${safeBody}</p>
${action}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:25px 0 20px;"><tr><td bgcolor="#eef2f8" style="padding:12px 14px;border-radius:6px;font-size:14px;line-height:1.5;color:#101b2d;"><strong>Référence :</strong> ${safeReference}</td></tr></table>
<p style="margin:0;color:#101b2d;font-size:16px;line-height:1.5;">L’équipe Naleta Story</p>
</td></tr>
<tr><td bgcolor="#f6f8fc" style="padding:15px 24px;border-top:1px solid #dce3ec;border-radius:0 0 9px 9px;color:#526174;font-size:13px;line-height:1.5;">Naleta Story · Raconter la RDC telle qu’elle est vraiment.</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body></html>`;
}
