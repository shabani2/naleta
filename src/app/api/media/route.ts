import { NextResponse } from "next/server";

import { getSessionUser } from "@/lib/session";
import { isMediaPublic, mediaUrl, uploadCoverImage } from "@/features/media/service";
import { httpStatus } from "@/lib/errors";
import { getEnv } from "@/lib/env";
import { hasTrustedOrigin } from "@/features/media/request-origin";
import { MediaBodyTooLargeError, readBoundedMediaBody } from "@/features/media/request-body";

/** Téléverse une image de couverture (équipe de rédaction uniquement). */
export async function POST(request: Request): Promise<NextResponse> {
  if (!hasTrustedOrigin(request)) return NextResponse.json({ error: { code: "forbidden", message: "Origine refusée. Rechargez le formulaire." } }, { status: 403 });
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Connexion requise" } }, { status: 401 });
  }
  let form: FormData;
  try {
    const bytes = await readBoundedMediaBody(request, getEnv().MAX_IMAGE_BYTES + 65_536);
    form = await new Response(bytes, { headers: { "Content-Type": request.headers.get("content-type") ?? "" } }).formData();
  } catch (error) {
    if (error instanceof MediaBodyTooLargeError) return NextResponse.json({ error: { code: "payload_too_large", message: "Image trop lourde. Choisissez un fichier de 5 Mo maximum." } }, { status: 413 });
    return NextResponse.json(
      { error: { code: "bad_request", message: "Formulaire multipart invalide" } },
      { status: 400 },
    );
  }
  const file = form.get("file");
  const altText = form.get("altText");
  const credit = form.get("credit");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: { code: "validation", message: "Fichier image requis" } },
      { status: 422 },
    );
  }
  if (file.size > getEnv().MAX_IMAGE_BYTES) return NextResponse.json({ error: { code: "payload_too_large", message: "Image trop lourde. Choisissez un fichier de 5 Mo maximum." } }, { status: 413 });
  const buffer = Buffer.from(await file.arrayBuffer());
  const result = await uploadCoverImage(user, {
    buffer,
    filename: file.name,
    altText: typeof altText === "string" ? altText : undefined,
    credit: typeof credit === "string" ? credit : undefined,
  });
  if (!result.ok) {
    return NextResponse.json(
      { error: { code: result.error.code, message: result.error.message } },
      { status: httpStatus[result.error.code] },
    );
  }
  return NextResponse.json(
    { data: { ...result.data, url: mediaUrl(result.data.id) } },
    { status: 201 },
  );
}

/** Lecture d'un média : publique si couverture d'un article publié, privée sinon. */
export async function GET(request: Request): Promise<NextResponse> {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json(
      { error: { code: "bad_request", message: "Identifiant de média requis" } },
      { status: 400 },
    );
  }
  const visible = await isMediaPublic(id).catch(() => false);
  if (!visible) {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: { code: "unauthorized", message: "Connexion requise" } },
        { status: 401 },
      );
    }
  }
  return NextResponse.redirect(new URL(`/api/media/${id}`, request.url));
}
