import { randomUUID } from "node:crypto";
import { beforeAll, afterAll, describe, expect, it } from "vitest";
import sharp from "sharp";
import { db } from "@/lib/db";
import { beginRemoteUpload, completeRemoteUpload } from "@/features/media/remote-upload";
import { readStoredMedia, deleteStoredMedia } from "@/features/media/storage";
import { hashPassword } from "@/lib/password";
import type { SessionUser } from "@/lib/permissions";
describe("téléversement S3 réel sur service isolé", () => {
  let user: SessionUser; let bytes: Buffer;
  beforeAll(async () => {
    const endpoint = new URL(process.env["S3_ENDPOINT"] ?? "");
    if (!["localhost","127.0.0.1"].includes(endpoint.hostname) || !process.env["S3_BUCKET"]?.startsWith("naleta-test-") || process.env["STORAGE_DRIVER"] !== "s3") throw new Error("Stockage local isolé requis.");
    user = await db.user.create({ data: { id: randomUUID(), email:`${randomUUID()}@example.test`,displayName:"Démo stockage", role:"EDITOR",passwordHash:await hashPassword(randomUUID()) } });
    bytes = await sharp({create:{width:32,height:24,channels:3,background:"#0759c7"}}).png().toBuffer();
  });
  afterAll(async () => {
    if (user) {
      const uploads = await db.mediaUpload.findMany({where:{uploaderId:user.id}}); const media = await db.mediaAsset.findMany({where:{uploaderId:user.id}});
      for (const item of [...uploads,...media]) await deleteStoredMedia(item.storageKey).catch(() => undefined);
      await db.mediaUpload.deleteMany({where:{uploaderId:user.id}}); await db.auditEvent.deleteMany({where:{actorId:user.id}}); await db.mediaAsset.deleteMany({where:{uploaderId:user.id}}); await db.user.delete({where:{id:user.id}});
    }
    await db.$disconnect();
  });
  async function stage(body: Buffer = bytes, size = body.length, mimeType = "image/png") {
    const begun = await beginRemoteUpload(user,{byteSize:size,mimeType,originalFilename:"../../cacao.png",altText:"Image de démonstration"});
    expect(begun.ok).toBe(true); if (!begun.ok || begun.data.driver !== "s3") throw new Error("Ticket attendu.");
    const url = new URL(begun.data.url); expect(url.searchParams.get("X-Amz-SignedHeaders")).toContain("content-length");
    const response = await fetch(url,{method:"PUT",headers:{"Content-Type":mimeType},body:new Uint8Array(body)}); expect(response.status).toBe(200);
    return begun.data.uploadId;
  }
  it("signe un PUT, contrôle le propriétaire et finalise une seule fois sous concurrence", async () => {
    const id = await stage();
    expect((await completeRemoteUpload({...user,id:randomUUID()},id)).ok).toBe(false);
    const results = await Promise.all([completeRemoteUpload(user,id),completeRemoteUpload(user,id)]);
    expect(results.filter(r=>r.ok)).toHaveLength(1);
    const row = await db.mediaAsset.findFirstOrThrow({where:{uploaderId:user.id}});
    expect(row.originalFilename).toBe("cacao.png");
    expect(row.mimeType).toBe("image/webp");
    const stored = await readStoredMedia(row.storageKey,5242880);
    expect(await sharp(stored).raw().toBuffer()).toEqual(await sharp(bytes).raw().toBuffer());
    expect((await completeRemoteUpload(user,id)).ok).toBe(false);
  });
  it("refuse une session obsolète, une échéance dépassée et un format frauduleux", async () => {
    const id = await stage();
    expect((await completeRemoteUpload({...user,sessionVersion:user.sessionVersion+1},id)).ok).toBe(false);
    await db.mediaUpload.update({where:{id},data:{expiresAt:new Date(0)}});
    expect((await completeRemoteUpload(user,id)).ok).toBe(false);
    const bad = await stage(Buffer.from("<svg>invalid image</svg>"));
    expect((await completeRemoteUpload(user,bad)).ok).toBe(false);
  });
  it("place un GIF en quarantaine, puis conserve uniquement la couverture WebP normalisée", async () => {
    const gif = await sharp(bytes).gif().toBuffer();
    const id = await stage(gif, gif.length, "image/gif");
    const final = await completeRemoteUpload(user, id);
    expect(final).toMatchObject({ ok: true, data: { mimeType: "image/webp", width: 32, height: 24 } });
    if (!final.ok) throw new Error(final.error.message);
    const row = await db.mediaAsset.findUniqueOrThrow({ where: { id: final.data.id } });
    expect(row.storageKey).toMatch(/\.webp$/);
    expect((await sharp(await readStoredMedia(row.storageKey, 4_000_000)).metadata()).format).toBe("webp");
    const ticket = await db.mediaUpload.findUniqueOrThrow({ where: { id } });
    await expect(readStoredMedia(ticket.storageKey, 5_242_880)).rejects.toThrow();
  });
  it("borne les lectures et refuse les droits absents", async () => {
    expect((await beginRemoteUpload({...user,mustChangePassword:true},{byteSize:10,mimeType:"image/png"})).ok).toBe(false);
    const row = await db.mediaAsset.findFirstOrThrow({where:{uploaderId:user.id}});
    await expect(readStoredMedia(row.storageKey,1)).rejects.toThrow();
  });
});
