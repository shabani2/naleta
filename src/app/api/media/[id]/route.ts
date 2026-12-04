import { NextResponse } from "next/server";

import { getSessionUser } from "@/lib/session";
import { isMediaPublic, readMediaFile } from "@/features/media/service";

export const dynamic = "force-dynamic";

function contentType(mimeType: string): string {
  if (mimeType === "image/png") return "image/png";
  if (mimeType === "image/webp") return "image/webp";
  return "image/jpeg";
}

/**
 * Sert un média après contrôle de visibilité à chaque requête :
 * couverture d'un article publié (public), sinon équipe de rédaction.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const { id } = await params;
  const visible = await isMediaPublic(id).catch(() => false);
  if (!visible) {
    const user = await getSessionUser().catch(() => null);
    if (!user) {
      return NextResponse.json(
        { error: { code: "not_found", message: "Média introuvable" } },
        { status: 404 },
      );
    }
  }
  let file: Awaited<ReturnType<typeof readMediaFile>>;
  try {
    file = await readMediaFile(id);
    if (!file) throw new Error("Absent");
  } catch {
    return NextResponse.json(
      { error: { code: "not_found", message: "Média introuvable" } },
      { status: 404 },
    );
  }
  return new NextResponse(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": contentType(file.mimeType),
      "Content-Length": String(file.bytes.length),
      // Contenu révocable : pas de cache immutable partagé.
      "Cache-Control": "private, no-store",
    },
  });
}
