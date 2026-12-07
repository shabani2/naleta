/** Contrat partagé par le sélecteur de fichiers, le client et l’API. */
export const IMAGE_INPUT_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif", "image/tiff", "image/bmp"] as const;
export type ImageInputType = (typeof IMAGE_INPUT_TYPES)[number];
export const IMAGE_INPUT_EXTENSIONS = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp",
  gif: "image/gif", avif: "image/avif", tif: "image/tiff", tiff: "image/tiff", bmp: "image/bmp",
} as const satisfies Record<string, ImageInputType>;
export const IMAGE_ACCEPT = [...IMAGE_INPUT_TYPES, ...Object.keys(IMAGE_INPUT_EXTENSIONS).map((extension) => `.${extension}`)].join(",");
export const IMAGE_INPUT_LABEL = "JPEG, PNG, WebP, AVIF, GIF, TIFF ou BMP";
export const MAX_UPLOAD_IMAGE_BYTES = 5 * 1024 * 1024;

const supported: ReadonlySet<string> = new Set(IMAGE_INPUT_TYPES);
export function browserImageType(file: Pick<File, "name" | "type">): ImageInputType | null {
  const type = file.type.toLowerCase().trim();
  if (supported.has(type)) return type as ImageInputType;
  if (type === "image/jpg" || type === "image/pjpeg") return "image/jpeg";
  if (type === "image/x-ms-bmp" || type === "image/x-bmp") return "image/bmp";
  if (type === "image/x-tiff") return "image/tiff";
  if (type && type !== "application/octet-stream") return null;
  const extension = file.name.split(".").at(-1)?.toLowerCase() ?? "";
  return Object.hasOwn(IMAGE_INPUT_EXTENSIONS, extension)
    ? IMAGE_INPUT_EXTENSIONS[extension as keyof typeof IMAGE_INPUT_EXTENSIONS]
    : null;
}
