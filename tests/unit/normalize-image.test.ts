import { createHash } from "node:crypto";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { browserImageType, IMAGE_INPUT_TYPES, type ImageInputType } from "@/features/media/formats";
import { MAX_NORMALIZED_IMAGE_BYTES, normalizeImage } from "@/features/media/normalize-image";
import { detectMime } from "@/features/media/validation";

const source = () => sharp({ create: { width: 24, height: 16, channels: 3, background: "#226799" } });
function bmp(): Buffer {
  const buffer = Buffer.alloc(62);
  buffer.write("BM"); buffer.writeUInt32LE(buffer.length, 2); buffer.writeUInt32LE(54, 10);
  buffer.writeUInt32LE(40, 14); buffer.writeInt32LE(2, 18); buffer.writeInt32LE(1, 22);
  buffer.writeUInt16LE(1, 26); buffer.writeUInt16LE(24, 28);
  buffer.set([0x99, 0x67, 0x22, 0x99, 0x67, 0x22], 54);
  return buffer;
}

const encoders: Record<ImageInputType, () => Promise<Buffer>> = {
  "image/jpeg": () => source().jpeg().toBuffer(),
  "image/png": () => source().png().toBuffer(),
  "image/webp": () => source().webp().toBuffer(),
  "image/gif": () => source().gif().toBuffer(),
  "image/avif": () => source().avif().toBuffer(),
  "image/tiff": () => source().tiff().toBuffer(),
  "image/bmp": async () => bmp(),
};

describe("formats et normalisation de couverture", () => {
  it.each(IMAGE_INPUT_TYPES)("reconnaît %s et produit un WebP valide", async (mime) => {
    const original = await encoders[mime]();
    expect(detectMime(original)).toBe(mime);
    const converted = await normalizeImage(original, mime);
    expect(detectMime(converted.buffer)).toBe("image/webp");
    expect((await sharp(converted.buffer).metadata()).format).toBe("webp");
    expect(converted.width).toBe(mime === "image/bmp" ? 2 : 24);
    expect(converted.height).toBe(mime === "image/bmp" ? 1 : 16);
  });

  it("applique le plafond de sortie à un PNG dense de taille d’entrée valide", async () => {
    const width = 1536, height = 1024;
    const bytes = createHash("shake256", { outputLength: width * height * 3 }).update("naleta-cover-regression").digest();
    const original = await sharp(bytes, { raw: { width, height, channels: 3 } }).png().toBuffer();
    expect(original.length).toBeGreaterThan(MAX_NORMALIZED_IMAGE_BYTES);
    expect(original.length).toBeLessThan(5 * 1024 * 1024);
    const normalized = await normalizeImage(original, "image/png");
    expect(normalized.buffer.length).toBeLessThanOrEqual(MAX_NORMALIZED_IMAGE_BYTES);
    expect(normalized.width).toBe(width);
    expect(normalized.height).toBe(height);
  });

  it("réduit une couverture très large en conservant ses proportions", async () => {
    const original = await sharp({ create: { width: 3000, height: 20, channels: 3, background: "#226799" } }).jpeg().toBuffer();
    const normalized = await normalizeImage(original, "image/jpeg");
    expect(normalized.width).toBe(2400);
    expect(normalized.height).toBe(16);
  });

  it("conserve l’alpha et ne publie pas l’original", async () => {
    const original = await sharp({ create: { width: 20, height: 12, channels: 4, background: { r: 0, g: 130, b: 255, alpha: 0.5 } } }).png().toBuffer();
    const normalized = await normalizeImage(original, "image/png");
    expect((await sharp(normalized.buffer).metadata()).hasAlpha).toBe(true);
    expect(await sharp(normalized.buffer).raw().toBuffer()).toEqual(await sharp(original).raw().toBuffer());
  });

  it("refuse les variantes BMP non prises en charge et les données mal formées", async () => {
    const unsupported = bmp(); unsupported.writeUInt32LE(1, 30);
    await expect(normalizeImage(unsupported, "image/bmp")).rejects.toMatchObject({ reason: "decode" });
    await expect(normalizeImage(Buffer.from("GIF89a"), "image/gif")).rejects.toMatchObject({ reason: "decode" });
    const large = bmp(); large.writeInt32LE(6000, 18); large.writeInt32LE(5000, 22);
    await expect(normalizeImage(large, "image/bmp")).rejects.toMatchObject({ reason: "dimensions" });
  });

  it("aide le navigateur sans approuver un fichier actif ou un original HEIC", () => {
    expect(browserImageType({ name: "Photo.TIFF", type: "" })).toBe("image/tiff");
    expect(browserImageType({ name: "Atelier.bmp", type: "image/x-ms-bmp" })).toBe("image/bmp");
    expect(browserImageType({ name: "Plan.png", type: "image/svg+xml" })).toBeNull();
    expect(browserImageType({ name: "Photo.heic", type: "image/heic" })).toBeNull();
  });
});
