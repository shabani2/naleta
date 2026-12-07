import { describe, expect, it } from "vitest";
import { MediaBodyTooLargeError, readBoundedMediaBody } from "@/features/media/request-body";
import { normalizeMediaFilename } from "@/features/media/validation";

describe("corps et noms des médias", () => {
  it("refuse un corps trop grand, même sans longueur déclarée", async () => {
    await expect(readBoundedMediaBody(new Request("http://localhost/upload", { method: "POST", body: new Uint8Array(100) }), 32)).rejects.toBeInstanceOf(MediaBodyTooLargeError);
  });
  it("refuse la longueur déclarée avant de consommer le corps", async () => {
    const request = new Request("http://localhost/upload", { method: "POST", headers: { "Content-Length": "1000" }, body: "petit" });
    await expect(readBoundedMediaBody(request, 32)).rejects.toBeInstanceOf(MediaBodyTooLargeError);
    expect(request.bodyUsed).toBe(false);
  });
  it("conserve un multipart autorisé sans modifier son contenu", async () => {
    const form = new FormData(); form.set("file", new File(["image"], "cacao.png", { type: "image/png" }));
    const request = new Request("http://localhost/upload", { method: "POST", body: form });
    const bytes = await readBoundedMediaBody(request, 1024);
    const restored = await new Response(bytes, { headers: { "Content-Type": request.headers.get("content-type")! } }).formData();
    expect((restored.get("file") as File).name).toBe("cacao.png");
  });
  it("ne conserve ni répertoire ni caractère de contrôle dans le nom", () => {
    expect(normalizeMediaFilename("C:\\photos\\cacao.png")).toBe("cacao.png");
    expect(normalizeMediaFilename("../../café\u0000.jpg")).toBe("café.jpg");
    expect(normalizeMediaFilename("..")).toBeNull();
    expect(normalizeMediaFilename("x".repeat(300))).toHaveLength(180);
  });
});
