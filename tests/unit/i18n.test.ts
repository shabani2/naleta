import { describe, expect, it, vi } from "vitest";
import { isLanguage, languageOrDefault } from "@/features/i18n/language";
import { planTranslation } from "@/features/i18n/text-plan";
import { translatePublishedContent, translateWithAzure } from "@/features/i18n/translator";

describe("traduction des contenus publics", () => {
  it("borne la langue et utilise le français par défaut", () => {
    expect(isLanguage("sw")).toBe(true);
    expect(languageOrDefault("de")).toBe("fr");
  });

  it("prépare uniquement le texte éditorial et garde structure, liens et contacts", () => {
    const doc = { type: "doc", content: [
      { type: "paragraph", content: [{ type: "text", text: "La ville de Goma", marks: [{ type: "link", attrs: { href: "https://example.org" } }] }, { type: "text", text: "info@example.org" }] },
      { type: "codeBlock", content: [{ type: "text", text: "const account = value" }] },
    ] };
    const plan = planTranslation({ title: "La ville de Goma", excerpt: "Un récit" }, doc);
    expect(plan.sources).toEqual(["La ville de Goma", "Un récit"]);
    const translated = plan.apply(["The city of Goma", "A story"]);
    expect(translated.fields.title).toBe("The city of Goma");
    expect(translated.document).toMatchObject({ content: [{ content: [{ text: "The city of Goma", marks: [{ attrs: { href: "https://example.org" } }] }, { text: "info@example.org" }] }, { content: [{ text: "const account = value" }] }] });
    expect(doc.content[0].content[0].text).toBe("La ville de Goma");
    expect(() => plan.apply(["incomplet"])).toThrow();
  });

  it("utilise la langue source déclarée, y compris le swahili", async () => {
    const reply = Response.json([{ translations: [{ text: "City of Goma", to: "en" }] }]);
    const transport = vi.fn<typeof fetch>().mockResolvedValue(reply);
    await expect(translateWithAzure(["Mji wa Goma"], "sw", "en", "fake-unit-key", "test-region", transport)).resolves.toEqual(["City of Goma"]);
    expect(transport.mock.calls[0]?.[0]).toContain("from=sw&to=en");
    expect(transport.mock.calls[0]?.[1]?.body).toBe(JSON.stringify([{ Text: "Mji wa Goma" }]));
  });

  it("garde le texte source pour un brouillon ou une publication future", async () => {
    const source = { sourceLanguage: "sw", status: "DRAFT", publishedAt: null };
    const original = { title: "Goma yetu" };
    await expect(translatePublishedContent(source, "en", original)).resolves.toMatchObject({ language: "sw", fields: original, state: "original" });
    await expect(translatePublishedContent({ ...source, status: "PUBLISHED", publishedAt: new Date(Date.now() + 100000) }, "en", original)).resolves.toMatchObject({ state: "original" });
  });
});
