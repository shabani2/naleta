import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { beginRemoteUpload } from "@/features/media/remote-upload";
import { hasTrustedOrigin } from "@/features/media/request-origin";
import { httpStatus } from "@/lib/errors";
export const runtime = "nodejs";
export async function POST(request: Request) {
  if (!hasTrustedOrigin(request)) return NextResponse.json({ error: { message: "Origine refusée. Rechargez le formulaire." } }, { status: 403 });
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: { message: "Session expirée. Reconnectez-vous." } }, { status: 401 });
  try {
    const raw = await request.text(); if (raw.length > 4096) return NextResponse.json({ error: { message: "Requête trop longue. Réduisez les champs du formulaire." } }, { status: 413 });
    const result = await beginRemoteUpload(user, JSON.parse(raw));
    return NextResponse.json(result.ok ? { data: result.data } : { error: result.error }, { status: result.ok ? 200 : httpStatus[result.error.code], headers: { "Cache-Control": "no-store" } });
  } catch { return NextResponse.json({ error: { message: "Téléversement indisponible. Rechargez le formulaire." } }, { status: 400 }); }
}
