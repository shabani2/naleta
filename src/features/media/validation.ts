import { createHash } from "node:crypto";

/** Clé opaque d'un média (jamais de chemin disque exposé). */
export function mediaUrl(id: string): string {
  return `/api/media/${id}`;
}

export function hashKey(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/** Nom d’affichage seulement : aucun répertoire ni caractère de contrôle conservé. */
export function normalizeMediaFilename(value: string): string | null {
  const name = value.replaceAll("\\", "/").split("/").at(-1)?.replace(/[\u0000-\u001f\u007f]/g, "").trim();
  return name && name !== "." && name !== ".." ? name.slice(0, 180) : null;
}

const SIGNATURES: { mime: string; prefix: Buffer }[] = [
  { mime: "image/jpeg", prefix: Buffer.from([0xff, 0xd8, 0xff]) },
  { mime: "image/png", prefix: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) },
  { mime: "image/webp", prefix: Buffer.from("RIFF") },
];

/** Vérifie la signature du fichier (refuse SVG, GIF, HTML et polyglottes). */
export function detectMime(buffer: Buffer): string | null {
  for (const { mime, prefix } of SIGNATURES) {
    if (buffer.subarray(0, prefix.length).equals(prefix)) {
      if (mime === "image/webp" && buffer.subarray(8, 12).toString("ascii") !== "WEBP") {
        return null;
      }
      return mime;
    }
  }
  return null;
}
