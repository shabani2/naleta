import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { completeRemoteUpload } from "@/features/media/remote-upload";
import { hasTrustedOrigin } from "@/features/media/request-origin";
import { httpStatus } from "@/lib/errors";
export const runtime = "nodejs";
export const maxDuration = 60;
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!hasTrustedOrigin(request)) return NextResponse.json({ error: { message: "Origine refusée. Rechargez le formulaire." } }, { status: 403 });
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: { message: "Session expirée. Reconnectez-vous." } }, { status: 401 });
  const { id } = await params;
  const result = await completeRemoteUpload(user, id);
  return NextResponse.json(result.ok ? { data: result.data } : { error: result.error }, { status: result.ok ? 201 : httpStatus[result.error.code], headers: { "Cache-Control": "no-store" } });
}
