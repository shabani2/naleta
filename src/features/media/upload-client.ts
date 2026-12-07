import { browserImageType, IMAGE_INPUT_LABEL } from "./formats";

/** Le fichier va directement dans la zone privée S3 ; seul le résultat validé devient un média. */
export async function uploadMedia(form: FormData): Promise<Response> {
  const file = form.get("file");
  if (!(file instanceof File)) throw new Error("Choisissez une image.");
  const mimeType = browserImageType(file);
  if (!mimeType) return Response.json({
    error: { code: "validation", message: `Format refusé : choisissez un fichier ${IMAGE_INPUT_LABEL}.` },
  }, { status: 422 });
  const ticketResponse = await fetch("/api/media/uploads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ originalFilename: file.name.slice(0, 180), byteSize: file.size, mimeType, altText: String(form.get("altText") ?? ""), credit: String(form.get("credit") ?? "") }) });
  if (!ticketResponse.ok) return ticketResponse;
  const payload = await ticketResponse.json() as { data: { driver: string; url?: string; uploadId?: string } };
  if (payload.data.driver === "local") return fetch("/api/media", { method: "POST", body: form });
  const uploaded = await fetch(payload.data.url!, { method: "PUT", headers: { "Content-Type": mimeType }, body: file });
  if (!uploaded.ok) throw new Error("Téléversement interrompu. Réessayez avec le même fichier.");
  return fetch(`/api/media/uploads/${payload.data.uploadId}`, { method: "POST" });
}
