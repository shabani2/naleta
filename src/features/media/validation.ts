import { createHash } from "node:crypto";
import type { ImageInputType } from "./formats";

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

const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const jpeg = Buffer.from([0xff, 0xd8, 0xff]);
const tiff = [Buffer.from([0x49, 0x49, 0x2a, 0]), Buffer.from([0x4d, 0x4d, 0, 0x2a])];

function isAvif(buffer: Buffer): boolean {
  if (buffer.length < 16 || buffer.toString("ascii", 4, 8) !== "ftyp") return false;
  const end = buffer.readUInt32BE(0);
  if (end < 16 || end > buffer.length || end > 4096) return false;
  const brand = (offset: number) => ["avif", "avis"].includes(buffer.toString("ascii", offset, offset + 4));
  if (brand(8)) return true;
  for (let i = 16; i + 4 <= end; i += 4) if (brand(i)) return true;
  return false;
}

/** Seule la signature indique le format réel ; le décodage et le réencodage restent obligatoires. */
export function detectMime(buffer: Buffer): ImageInputType | null {
  if (buffer.subarray(0, jpeg.length).equals(jpeg)) return "image/jpeg";
  if (buffer.subarray(0, png.length).equals(png)) return "image/png";
  if (buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (["GIF87a", "GIF89a"].includes(buffer.toString("ascii", 0, 6))) return "image/gif";
  if (tiff.some((header) => buffer.subarray(0, 4).equals(header))) return "image/tiff";
  if (buffer.length >= 54 && buffer.toString("ascii", 0, 2) === "BM") return "image/bmp";
  if (isAvif(buffer)) return "image/avif";
  return null;
}
