import { describe, expect, it, vi } from "vitest";
import { isLanguage, languageOrDefault } from "@/features/i18n/language";
import { planTranslation } from "@/features/i18n/text-plan";
import { translatePublishedContent, translateWithCloudflare } from "@/features/i18n/translator";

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

  const account = "0123456789abcdef0123456789abcdef";

  it("envoie les codes déclarés dans les six sens FR/EN/SW sans modifier la ponctuation externe", async () => {
    const pairs = [["sw", "en"], ["sw", "fr"], ["fr", "sw"], ["fr", "en"], ["en", "sw"], ["en", "fr"]] as const;
    const transport = vi.fn<typeof fetch>().mockImplementation(async () => Response.json({ success: true, result: { translated_text: "Traduction" } }));
    for (const [from, to] of pairs) {
      await expect(translateWithCloudflare(["  Mji wa Goma\n"], from, to, account, "fake-unit-token", transport))
        .resolves.toEqual(["  Traduction\n"]);
      const [url, options] = transport.mock.calls.at(-1)!;
      expect(url).toBe("https://api.cloudflare.com/client/v4/accounts/" + account + "/ai/run/@cf/meta/m2m100-1.2b");
      expect(options?.body).toBe(JSON.stringify({ text: "Mji wa Goma", source_lang: from, target_lang: to }));
      expect(options?.headers).toMatchObject({ Authorization: "Bearer fake-unit-token" });
    }
  });

  it("découpe un long paragraphe sans omettre de texte et respecte l’ordre", async () => {
    const source = ("Goma iko kando ya ziwa Kivu. ").repeat(40).trim();
    const transport = vi.fn<typeof fetch>().mockImplementation(async (_url, options) => {
      const { text } = JSON.parse(String(options?.body));
      expect(text.length).toBeLessThanOrEqual(600);
      return Response.json({ success: true, result: { translated_text: text } });
    });
    await expect(translateWithCloudflare([source], "sw", "fr", account, "token", transport)).resolves.toEqual([source]);
    expect(transport.mock.calls.length).toBeGreaterThan(1);
  });

  it("ne prend pas un quota épuisé ou un message du modèle pour une traduction", async () => {
    const transport = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 429 }))
      .mockResolvedValueOnce(Response.json({ success: true, result: { translated_text: "ERROR: invalid target_lang" } }));
    await expect(translateWithCloudflare(["Goma"], "fr", "sw", account, "token", transport)).rejects.toThrow("unavailable");
    await expect(translateWithCloudflare(["Goma"], "fr", "sw", account, "token", transport)).rejects.toThrow("Invalid translation");
  });

  it("n’appelle pas le fournisseur hors staging même avec des identifiants", async () => {
    vi.stubEnv("APP_ENV", "production");
    vi.stubEnv("NALETA_TRANSLATION_ENABLED", "true");
    vi.stubEnv("NALETA_TRANSLATOR_CF_ACCOUNT_ID", account);
    vi.stubEnv("NALETA_TRANSLATOR_CF_API_TOKEN", "fake-unit-token");
    try {
      await expect(translatePublishedContent(
        { status: "PUBLISHED", publishedAt: new Date(0), sourceLanguage: "fr" }, "sw", { title: "Goma" },
      )).resolves.toMatchObject({ language: "fr", state: "fallback" });
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("garde le texte source pour un brouillon ou une publication future", async () => {
    const source = { sourceLanguage: "sw", status: "DRAFT", publishedAt: null };
    const original = { title: "Goma yetu" };
    await expect(translatePublishedContent(source, "en", original)).resolves.toMatchObject({ language: "sw", fields: original, state: "original" });
    await expect(translatePublishedContent({ ...source, status: "PUBLISHED", publishedAt: new Date(Date.now() + 100000) }, "en", original)).resolves.toMatchObject({ state: "original" });
  });
});
