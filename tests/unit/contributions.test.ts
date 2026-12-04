import { describe, expect, it } from "vitest";
import { CONSENT_VERSION, contributionFiltersSchema, convertContributionSchema, submitContributionSchema } from "@/features/contributions/schemas";
import { deriveExcerpt, textToTipTapDoc } from "@/features/contributions/text";
import { contributionClientIp } from "@/features/contributions/request";
import { parseAndValidateBody } from "@/features/articles/tiptap";

const valid = {
  kind: "SELF", submitterName: "Une contributrice", submitterEmail: "TEST@example.org",
  title: "Une histoire de démonstration", storyText: "Un récit de démonstration pour les tests. ".repeat(5),
  rightsConfirmed: true, consentConfirmed: true, consentVersion: CONSENT_VERSION,
  idempotencyKey: "ec77c0bc-f932-4d69-ad68-c23ff82e6440", website: "",
};
describe("contributions : validation et confidentialité", () => {
  it("normalise une proposition SELF et exige le sujet OTHER", () => {
    expect(submitContributionSchema.parse(valid).submitterEmail).toBe("test@example.org");
    expect(submitContributionSchema.safeParse({ ...valid, kind: "OTHER" }).success).toBe(false);
    expect(submitContributionSchema.safeParse({ ...valid, kind: "OTHER", subjectName: "Sujet public" }).success).toBe(true);
  });
  it.each(["rightsConfirmed", "consentConfirmed", "consentVersion", "idempotencyKey"])("refuse un accord ou une clé absent : %s", (field) => {
    expect(submitContributionSchema.safeParse({ ...valid, [field]: undefined }).success).toBe(false);
  });
  it("applique les limites serveur et les dates réelles", () => {
    expect(submitContributionSchema.safeParse({ ...valid, storyText: "a".repeat(99) }).success).toBe(false);
    expect(submitContributionSchema.safeParse({ ...valid, storyText: "a".repeat(10001) }).success).toBe(false);
    expect(contributionFiltersSchema.safeParse({ from: "2026-02-30" }).success).toBe(false);
    expect(contributionFiltersSchema.safeParse({ from: "2026-12-02", until: "2026-12-01" }).success).toBe(false);
  });
  it("exige un nom public explicite pour convertir un portrait", () => {
    expect(convertContributionSchema.safeParse({ target: "portrait", categoryId: "c", expectedVersion: 1 }).success).toBe(false);
    expect(convertContributionSchema.safeParse({ target: "portrait", categoryId: "c", expectedVersion: 1, fullName: "Sujet public", profession: "Artisane" }).success).toBe(true);
  });
  it("garde une tentative HTML dans un nœud texte inerte", () => {
    const payload = '<script>alert(1)</script>\n\nUn second paragraphe.';
    const parsed = parseAndValidateBody(textToTipTapDoc(payload));
    expect(parsed.doc.content).toHaveLength(2);
    expect(parsed.doc.content?.[0]?.content?.[0]?.type).toBe("text");
    expect(parsed.text).toContain("<script>");
    expect(deriveExcerpt("a".repeat(500))).toHaveLength(300);
  });
  it("ignore les en-têtes clients hors proxy explicitement approuvé", () => {
    const headers = new Headers({ "x-forwarded-for": "1.2.3.4", "x-real-ip": "127.0.0.2" });
    expect(contributionClientIp(headers, false)).toBe("unknown");
    expect(contributionClientIp(headers, true)).toBe("127.0.0.2");
    headers.set("x-real-ip", "1.2.3.4, 8.8.8.8");
    expect(contributionClientIp(headers, true)).toBe("unknown");
  });
});
