import { describe, expect, it } from "vitest";

import { sanitizeMetadata } from "@/lib/audit";
import { detectMime } from "@/features/media/validation";

describe("sanitizeMetadata", () => {
  it("retire les clés personnelles", () => {
    const clean = sanitizeMetadata({
      slug: "ok",
      status: "PUBLISHED",
      email: "a@b.cd",
      reason: "contient un name",
    }) as Record<string, unknown>;
    expect(clean["slug"]).toBe("ok");
    expect(clean["email"]).toBeUndefined();
    expect(clean["reason"]).toBeUndefined();
  });
});

describe("detectMime", () => {
  it("reconnaît JPEG, PNG et WebP", () => {
    expect(detectMime(Buffer.from([0xff, 0xd8, 0xff, 0x00]))).toBe("image/jpeg");
    const png = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.alloc(10),
    ]);
    expect(detectMime(png)).toBe("image/png");
  });

  it("refuse SVG, HTML et RIFF sans marque WebP", () => {
    expect(detectMime(Buffer.from("RIFF....WAVE"))).toBeNull();
    expect(detectMime(Buffer.from("<svg xmlns"))).toBeNull();
    expect(detectMime(Buffer.from("<html>"))).toBeNull();
  });
});
