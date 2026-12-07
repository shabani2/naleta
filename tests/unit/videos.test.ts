import { describe, expect, it } from "vitest";

import { formatDuration } from "@/features/videos/service";
import { normalizeVideoUrl } from "@/features/videos/provider";
import { createVideoSchema, updateVideoSchema } from "@/features/videos/schemas";

describe("normalizeVideoUrl", () => {
  it("accepte les formes YouTube courantes", () => {
    for (const url of [
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      "https://youtube.com/watch?v=dQw4w9WgXcQ&t=10s",
      "https://youtu.be/dQw4w9WgXcQ",
      "https://www.youtube.com/embed/dQw4w9WgXcQ",
      "https://www.youtube.com/shorts/dQw4w9WgXcQ",
      "https://www.youtube.com/live/dQw4w9WgXcQ",
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    ]) {
      const result = normalizeVideoUrl(url);
      expect(result?.provider).toBe("YOUTUBE");
      expect(result?.providerVideoId).toBe("dQw4w9WgXcQ");
      expect(result?.embedUrl).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    }
  });

  it("accepte les formes Vimeo courantes", () => {
    for (const url of [
      "https://vimeo.com/123456789",
      "https://www.vimeo.com/123456789",
      "https://player.vimeo.com/video/123456789",
    ]) {
      const result = normalizeVideoUrl(url);
      expect(result?.provider).toBe("VIMEO");
      expect(result?.providerVideoId).toBe("123456789");
      expect(result?.embedUrl).toBe("https://player.vimeo.com/video/123456789");
    }
  });

  it("rejette les URL hors providers et dangereuses", () => {
    expect(normalizeVideoUrl("https://www.dailymotion.com/video/x123")).toBeNull();
    expect(normalizeVideoUrl("https://example.com/video.mp4")).toBeNull();
    expect(normalizeVideoUrl("javascript:alert(1)")).toBeNull();
    expect(normalizeVideoUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(normalizeVideoUrl("https://www.youtube.com/watch?v=trop-court")).toBeNull();
    expect(normalizeVideoUrl("https://vimeo.com/pas-un-id")).toBeNull();
    expect(normalizeVideoUrl("")).toBeNull();
    expect(normalizeVideoUrl(undefined)).toBeNull();
    expect(normalizeVideoUrl("https://user:secret@www.youtube.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(normalizeVideoUrl("https://www.youtube.com:444/watch?v=dQw4w9WgXcQ")).toBeNull();
    // ID YouTube piégé par suffixe de chemin : rejeté.
    expect(normalizeVideoUrl("https://youtu.be/dQw4w9WgXcQ/evil")).toBeNull();
  });
});

describe("formatDuration", () => {
  it("formate minutes et heures", () => {
    expect(formatDuration(null)).toBeNull();
    expect(formatDuration(0)).toBeNull();
    expect(formatDuration(45)).toBe("0:45");
    expect(formatDuration(754)).toBe("12:34");
    expect(formatDuration(3723)).toBe("1:02:03");
  });
});

describe("video schemas", () => {
  const base = {
    title: "Reportage test",
    excerpt: "Chapô de test",
    sourceUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    categoryId: "abc",
  };

  it("valide une création complète", () => {
    expect(createVideoSchema.safeParse(base).success).toBe(true);
  });

  it("refuse une source non YouTube/Vimeo", () => {
    expect(
      createVideoSchema.safeParse({ ...base, sourceUrl: "https://example.com/x.mp4" }).success,
    ).toBe(false);
  });

  it("refuse un titre vide ou trop long", () => {
    expect(createVideoSchema.safeParse({ ...base, title: "" }).success).toBe(false);
    expect(createVideoSchema.safeParse({ ...base, title: "x".repeat(151) }).success).toBe(false);
  });

  it("exige expectedVersion pour une mise à jour", () => {
    expect(updateVideoSchema.safeParse({ title: "x" }).success).toBe(false);
    expect(updateVideoSchema.safeParse({ title: "x", expectedVersion: 1 }).success).toBe(true);
  });

  it("refuse une durée négative", () => {
    expect(updateVideoSchema.safeParse({ durationSeconds: -5, expectedVersion: 1 }).success).toBe(false);
    expect(updateVideoSchema.safeParse({ durationSeconds: 90, expectedVersion: 1 }).success).toBe(true);
  });
  it("borne la transcription et permet son retrait explicite", () => {
    expect(updateVideoSchema.safeParse({ transcript: "x".repeat(20_001), expectedVersion: 1 }).success).toBe(false);
    expect(updateVideoSchema.safeParse({ transcript: null, expectedVersion: 1 }).success).toBe(true);
    expect(updateVideoSchema.parse({ title: "Titre", expectedVersion: 1 }).transcript).toBeUndefined();
  });
});
