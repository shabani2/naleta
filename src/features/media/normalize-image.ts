import sharp, { type Metadata, type Sharp } from "sharp";
import type { ImageInputType } from "./formats";

export const MAX_IMAGE_PIXELS = 24_000_000;
export const MAX_NORMALIZED_IMAGE_BYTES = 4_000_000;
const MAX_DIMENSION = 2400;

export class ImageNormalizationError extends Error {
  constructor(readonly reason: "dimensions" | "decode" | "size") {
    super(reason);
  }
}

function checkDimensions(width: number | undefined, height: number | undefined) {
  if (!width || !height || width * height > MAX_IMAGE_PIXELS) throw new ImageNormalizationError("dimensions");
}

/** BMP Windows non compressé (BGR 24 bits ou BGRX 32 bits). Pas de palette ni de profil externe. */
function bmpPipeline(file: Buffer): Sharp {
  if (file.length < 54) throw new ImageNormalizationError("decode");
  const offset = file.readUInt32LE(10);
  const headerSize = file.readUInt32LE(14);
  const width = file.readInt32LE(18);
  const signedHeight = file.readInt32LE(22);
  const height = Math.abs(signedHeight);
  const bits = file.readUInt16LE(28);
  if (width < 1 || headerSize < 40 || offset < 14 + headerSize || (bits !== 24 && bits !== 32) ||
      file.readUInt16LE(26) !== 1 || file.readUInt32LE(30) !== 0) throw new ImageNormalizationError("decode");
  checkDimensions(width, height);
  const sample = bits / 8;
  const stride = Math.ceil(width * sample / 4) * 4;
  if (offset > file.length || stride * height > file.length - offset) throw new ImageNormalizationError("decode");
  const rgb = Buffer.allocUnsafe(width * height * 3);
  for (let y = 0; y < height; y++) {
    const row = offset + (signedHeight > 0 ? height - 1 - y : y) * stride;
    for (let x = 0; x < width; x++) {
      const src = row + x * sample;
      const dst = (y * width + x) * 3;
      rgb[dst] = file[src + 2]!;
      rgb[dst + 1] = file[src + 1]!;
      rgb[dst + 2] = file[src]!;
    }
  }
  return sharp(rgb, { raw: { width, height, channels: 3 }, limitInputPixels: MAX_IMAGE_PIXELS });
}

const decodedFormats: Record<Exclude<ImageInputType, "image/bmp">, string> = {
  "image/jpeg": "jpeg", "image/png": "png", "image/webp": "webp", "image/gif": "gif",
  "image/avif": "heif", "image/tiff": "tiff",
};

/** Les originaux ne sont jamais publiés. GIF/TIFF multipages : première image uniquement. */
export async function normalizeImage(
  original: Buffer, mime: ImageInputType,
): Promise<{ buffer: Buffer; width: number; height: number; mimeType: "image/webp"; extension: "webp" }> {
  try {
    const source = mime === "image/bmp"
      ? bmpPipeline(original)
      : sharp(original, { failOn: "warning", limitInputPixels: MAX_IMAGE_PIXELS, pages: 1 });
    const meta: Metadata = await source.metadata();
    checkDimensions(meta.width, meta.pageHeight ?? meta.height);
    if (mime !== "image/bmp" && meta.format !== decodedFormats[mime]) throw new ImageNormalizationError("decode");

    // Les graphiques PNG légers gardent leurs pixels ; les photos privilégient le poids et la lisibilité.
    const steps = [
      ...(mime === "image/png" && original.length <= 512 * 1024 ? [{ dimension: MAX_DIMENSION, lossless: true, quality: 84 }] : []),
      { dimension: MAX_DIMENSION, lossless: false, quality: 84 },
      { dimension: MAX_DIMENSION, lossless: false, quality: 72 },
      { dimension: 1600, lossless: false, quality: 72 },
      { dimension: 1200, lossless: false, quality: 66 },
    ];
    for (const { dimension, quality, lossless } of steps) {
      const result = await source.clone().rotate().resize({
        width: dimension, height: dimension, fit: "inside", withoutEnlargement: true,
      }).webp({ quality, lossless, effort: 4 }).toBuffer({ resolveWithObject: true });
      if (result.data.length <= MAX_NORMALIZED_IMAGE_BYTES) {
        return { buffer: result.data, width: result.info.width, height: result.info.height, mimeType: "image/webp", extension: "webp" };
      }
    }
    throw new ImageNormalizationError("size");
  } catch (error) {
    if (error instanceof ImageNormalizationError) throw error;
    if (error instanceof Error && /pixel limit/i.test(error.message)) throw new ImageNormalizationError("dimensions");
    throw new ImageNormalizationError("decode");
  }
}
