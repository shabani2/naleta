import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";
import { S3Client, GetObjectCommand, PutObjectCommand, DeleteObjectCommand, HeadBucketCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getEnv } from "@/lib/env";

export function assertStorageKey(key: string): string {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9/_.-]{0,299}$/.test(key) || key.split("/").some((p) => !p || p === "." || p === "..")) throw new Error("Clé de stockage invalide.");
  return key;
}
function localPath(key: string) {
  const root = resolve(getEnv().MEDIA_ROOT); const target = resolve(root, assertStorageKey(key));
  if (!target.startsWith(root + sep)) throw new Error("Chemin de stockage invalide.");
  return target;
}
function s3() {
  const env = getEnv();
  return new S3Client({ region: env.S3_REGION, endpoint: env.S3_ENDPOINT, forcePathStyle: true, credentials: { accessKeyId: env.S3_ACCESS_KEY_ID!, secretAccessKey: env.S3_SECRET_ACCESS_KEY! }, requestChecksumCalculation: "WHEN_REQUIRED", responseChecksumValidation: "WHEN_REQUIRED" });
}
export async function putStoredMedia(key: string, bytes: Buffer, mimeType: string) {
  const env = getEnv(); assertStorageKey(key);
  if (env.STORAGE_DRIVER === "local") { const target = localPath(key); await mkdir(dirname(target), { recursive: true }); await writeFile(target, bytes, { flag: "wx" }); return; }
  const client = s3();
  try { await client.send(new PutObjectCommand({ Bucket: env.S3_BUCKET, Key: env.S3_PREFIX + key, Body: bytes, ContentType: mimeType, ContentLength: bytes.length })); } finally { client.destroy(); }
}
export async function readStoredMedia(key: string, maxBytes: number): Promise<Buffer> {
  const env = getEnv(); assertStorageKey(key);
  if (env.STORAGE_DRIVER === "local") { const bytes = await readFile(localPath(key)); if (bytes.length > maxBytes) throw new Error("Fichier trop lourd."); return bytes; }
  const client = s3();
  try {
    const result = await client.send(new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: env.S3_PREFIX + key }));
    if (!result.Body || (result.ContentLength ?? 0) > maxBytes) { result.Body?.transformToWebStream().cancel().catch(() => undefined); throw new Error("Fichier trop lourd ou absent."); }
    const reader = result.Body.transformToWebStream().getReader(); const chunks: Uint8Array[] = []; let size = 0;
    try { for (;;) { const chunk = await reader.read(); if (chunk.done) break; size += chunk.value.length; if (size > maxBytes) { await reader.cancel(); throw new Error("Fichier trop lourd."); } chunks.push(chunk.value); } } finally { reader.releaseLock(); }
    return Buffer.concat(chunks);
  } finally { client.destroy(); }
}
export async function deleteStoredMedia(key: string) {
  const env = getEnv(); assertStorageKey(key);
  if (env.STORAGE_DRIVER === "local") { await unlink(localPath(key)); return; }
  const client = s3();
  try { await client.send(new DeleteObjectCommand({ Bucket: env.S3_BUCKET, Key: env.S3_PREFIX + key })); } finally { client.destroy(); }
}
/** Contrôle en lecture seule, sans exposer les informations du fournisseur. */
export async function checkStorageConnection() {
  const env = getEnv();
  if (env.STORAGE_DRIVER !== "s3") return;
  const client = s3();
  try { await client.send(new HeadBucketCommand({ Bucket: env.S3_BUCKET }), { abortSignal: AbortSignal.timeout(10000) }); }
  finally { client.destroy(); }
}
export async function signRawUpload(key: string, byteSize: number, mimeType: string) {
  const env = getEnv(); if (env.STORAGE_DRIVER !== "s3") throw new Error("Stockage distant requis."); assertStorageKey(key);
  const client = s3();
  try { return await getSignedUrl(client, new PutObjectCommand({ Bucket: env.S3_BUCKET, Key: env.S3_PREFIX + key, ContentLength: byteSize, ContentType: mimeType }), { expiresIn: 600, signableHeaders: new Set(["content-length", "content-type"]) }); } finally { client.destroy(); }
}
