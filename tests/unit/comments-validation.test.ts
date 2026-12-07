import { describe, expect, it } from "vitest";
import { commentTargetSchema, moderationSchema, visitorCommentSchema } from "@/features/comments/validation";

describe("commentaires publics : validation", () => {
  const id = "131f9fce-778b-416c-825d-d2c585ccdb71";

  it("normalise le pseudonyme et conserve une réponse écrite sur plusieurs lignes", () => {
    expect(visitorCommentSchema.parse({ name: "  Nadia   M.  ", body: " Un beau récit.\nMerci pour ce portrait.  " }))
      .toEqual({ name: "Nadia M.", body: "Un beau récit.\nMerci pour ce portrait." });
  });

  it("refuse les champs vides et les longueurs hors limites", () => {
    expect(visitorCommentSchema.safeParse({ name: "  ", body: "Un beau récit." }).success).toBe(false);
    expect(visitorCommentSchema.safeParse({ name: "Nadia", body: "Oui" }).success).toBe(false);
    expect(visitorCommentSchema.safeParse({ name: "N".repeat(61), body: "Merci beaucoup." }).success).toBe(false);
    expect(visitorCommentSchema.safeParse({ name: "Nadia", body: "B".repeat(1501) }).success).toBe(false);
  });

  it("accepte seulement les quatre types et une décision qui change le statut", () => {
    for (const kind of ["article", "portrait", "video", "photo"]) expect(commentTargetSchema.safeParse({ kind, id }).success).toBe(true);
    expect(commentTargetSchema.safeParse({ kind: "contribution", id }).success).toBe(false);
    expect(moderationSchema.safeParse({ id, expected: "APPROVED", decision: "REJECTED" }).success).toBe(true);
    expect(moderationSchema.safeParse({ id, expected: "APPROVED", decision: "APPROVED" }).success).toBe(false);
  });
});
