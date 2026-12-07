import { NextResponse } from "next/server";

import { db } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { verifyMailTransport } from "@/features/notifications/email";
import { checkStorageConnection } from "@/features/media/storage";

export const dynamic = "force-dynamic";

let smtpProbe: Promise<void> | undefined;

/** Readiness : SQL et stockage distant, sans détails de connexion. */
export async function GET(): Promise<NextResponse> {
  try {
    await db.$queryRaw`SELECT 1`;
    await checkStorageConnection();
    const env = getEnv();
    if (env.APP_ENV === "staging" && process.env["MAIL_DIAGNOSTICS"] === "true") {
      smtpProbe ??= verifyMailTransport(env).then((outcome) => {
        console.info("[naleta-smtp-probe]", { outcome });
      });
      await smtpProbe;
    }
    return NextResponse.json({ status: "ok" });
  } catch {
    return NextResponse.json({ status: "unavailable" }, { status: 503 });
  }
}
