import { createHmac } from "node:crypto";

import type { AppEnv } from "@/lib/env";

export type ContributionMailKind = "received" | "needs-info" | "accepted" | "rejected" | "editorial-reply" | "new-for-admin" | "assigned";

export type MailRoutingSettings = Pick<AppEnv,
  "APP_ENV" | "MAIL_ENABLED" | "MAIL_REPLY_TO" | "MAIL_RECIPIENT_OVERRIDE"
  | "MAIL_CONTRIBUTOR_RECIPIENT_ALLOWLIST" | "MAIL_INTERNAL_RECIPIENT_OVERRIDE"
>;

export type ContributionMailRoute = {
  to: string;
  replyTo: string;
  mode: "production" | "preview-direct-editorial" | "preview-allowlisted-contributor" | "preview-internal" | "preview-fallback";
};

/** Only staff-confirmed replies go directly to the stored address on staging.
 * Public submissions alone never enable direct automatic mail.
 */
export function resolveContributionMailRoute(env: MailRoutingSettings, kind: ContributionMailKind, address: string): ContributionMailRoute | null {
  if (!env.MAIL_ENABLED || !address || !env.MAIL_REPLY_TO) return null;
  if (env.APP_ENV === "production") return { to: address, replyTo: env.MAIL_REPLY_TO, mode: "production" };

  const fallback = env.MAIL_RECIPIENT_OVERRIDE;
  if (!fallback) return null;
  if (env.APP_ENV === "staging") {
    const team = env.MAIL_INTERNAL_RECIPIENT_OVERRIDE;
    if (kind === "editorial-reply") {
      return { to: address, replyTo: team || env.MAIL_REPLY_TO, mode: "preview-direct-editorial" };
    }
    if (kind === "new-for-admin" || kind === "assigned") {
      if (team) return { to: team, replyTo: team, mode: "preview-internal" };
    } else {
      const normalized = address.trim().toLowerCase();
      if (env.MAIL_CONTRIBUTOR_RECIPIENT_ALLOWLIST?.includes(normalized)) {
        return { to: normalized, replyTo: team || fallback, mode: "preview-allowlisted-contributor" };
      }
    }
  }
  return { to: fallback, replyTo: fallback, mode: "preview-fallback" };
}

/**
 * Preserve legacy fingerprints for unchanged queued routes. A newly enabled
 * direct Preview route must also bind the controlled Reply-To.
 */
export function editorialReplyFingerprint(
  env: MailRoutingSettings & Pick<AppEnv, "AUTH_SECRET">,
  address: string,
): string | null {
  const route = resolveContributionMailRoute(env, "editorial-reply", address);
  if (!route) return null;
  const parts = ["naleta-editorial-reply", env.APP_ENV, address, route.to];
  if (route.mode === "preview-direct-editorial") parts.push(route.mode, route.replyTo);
  return createHmac("sha256", env.AUTH_SECRET).update(JSON.stringify(parts)).digest("hex");
}
