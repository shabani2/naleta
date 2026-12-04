import { NextResponse } from "next/server";

import { db } from "@/lib/db";
import { checkStorageConnection } from "@/features/media/storage";

export const dynamic = "force-dynamic";

/** Readiness : SQL et stockage distant, sans détails de connexion. */
export async function GET(): Promise<NextResponse> {
  try {
    await db.$queryRaw`SELECT 1`;
    await checkStorageConnection();
    return NextResponse.json({ status: "ok" });
  } catch {
    return NextResponse.json({ status: "unavailable" }, { status: 503 });
  }
}
