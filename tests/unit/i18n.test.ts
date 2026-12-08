import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isLanguage, languageOrDefault } from "@/features/i18n/language";
import { planTranslation } from "@/features/i18n/text-plan";
import { translatePublishedContent, translateWithCloudflare } from "@/features/i18n/translator";

// Simulation du cache Next : seuls les succès persistent, sans appeler Cloudflare.
const cache = vi.hoisted(() => new Map<string, unknown>());
vi.mock("next/cache", () => ({
  unstable_cache: (read: () => Promise<unknown>, keys: string[]) => async () => {
    const key = JSON.stringify(keys);
    if (cache.has(key)) return cache.get(key);
    const result = await read();
    cache.set(key, result);
    return result;
  },
}));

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

describe("lecture multilingue avec le fournisseur simulé", () => {
  const source = { status: "PUBLISHED", publishedAt: new Date(0), sourceLanguage: "fr" };
  const response = (text: string) => Response.json({ success: true, result: { translated_text: text } });
  const transport = vi.fn<typeof fetch>();

  beforeEach(() => {
    cache.clear();
    transport.mockReset().mockImplementation(async (_url, options) => {
      const input = JSON.parse(String(options?.body)) as { text: string; target_lang: string };
      return response(input.target_lang + ": " + input.text);
    });
    vi.stubGlobal("fetch", transport);
    vi.stubEnv("APP_ENV", "staging");
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("NALETA_TRANSLATION_ENABLED", "true");
    vi.stubEnv("NALETA_TRANSLATOR_CF_ACCOUNT_ID", "0123456789abcdef0123456789abcdef");
    vi.stubEnv("NALETA_TRANSLATOR_CF_API_TOKEN", "fake-unit-token");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it.each([
    ["fr", "en", "À Goma, un atelier de couture partage ses machines."],
    ["fr", "sw", "À Goma, un atelier de couture partage ses machines."],
    ["sw", "fr", "Mkulima wa mboga anauza mavuno yake sokoni."],
    ["sw", "en", "Mkulima wa mboga anauza mavuno yake sokoni."],
    ["en", "fr", "The video shows how the workshop repairs bicycles."],
    ["en", "sw", "The video shows how the workshop repairs bicycles."],
  ] as const)("traduit %s vers %s, réutilise le résultat et retrouve l’original", async (from, to, title) => {
    const fields = { title };
    const published = { ...source, sourceLanguage: from };
    const first = await translatePublishedContent(published, to, fields);
    expect(first).toMatchObject({ state: "translated", language: to, fields: { title: to + ": " + title } });
    expect(await translatePublishedContent(published, to, fields)).toEqual(first);
    expect(transport).toHaveBeenCalledTimes(1);
    const original = await translatePublishedContent(published, from, fields);
    expect(original).toMatchObject({ state: "original", language: from, fields });
    expect(original.fields).toBe(fields);
    expect(transport).toHaveBeenCalledTimes(1);
  });

  it("recalcule après correction du texte source", async () => {
    await translatePublishedContent(source, "en", { title: "Atelier de couture à Goma" });
    const corrected = await translatePublishedContent(source, "en", { title: "Atelier de couture à Goma et Bukavu" });
    expect(corrected.fields.title).toBe("en: Atelier de couture à Goma et Bukavu");
    expect(transport).toHaveBeenCalledTimes(2);
  });

  it("ne transmet aucun champ hors liste, même identique au titre", async () => {
    const fields = {
      title: "Atelier de couture à Goma",
      fullName: "Atelier de couture à Goma",
      email: "Une adresse confidentielle sans arobase",
      phone: "Un numéro confidentiel",
      address: "Une adresse professionnelle",
      submitterName: "Une identité privée",
      sourceUrl: "https://example.org/video",
      slug: "atelier-goma",
      coverMediaId: "media-original",
    };
    const local = await translatePublishedContent(source, "en", fields);
    expect(transport).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(transport.mock.calls[0][1]?.body))).toMatchObject({ text: fields.title });
    expect(local.fields).toEqual({ ...fields, title: "en: " + fields.title });
  });

  it("traduit la description et la transcription vidéo en conservant liens et médias", async () => {
    const document = { type: "doc", content: [
      { type: "paragraph", content: [{ type: "text", text: "A workshop in Goma.", marks: [{ type: "link", attrs: { href: "https://example.org/workshop" } }] }] },
      { type: "image", attrs: { assetId: "original-media", alt: "Workshop" } },
    ] };
    const original = structuredClone(document);
    const local = await translatePublishedContent(
      { ...source, sourceLanguage: "en" }, "sw",
      { title: "Repairing bicycles", transcript: "We repair bicycles together." }, document,
    );
    expect(local.fields.transcript).toBe("sw: We repair bicycles together.");
    expect(local.document).toMatchObject({ content: [
      { content: [{ text: "sw: A workshop in Goma.", marks: [{ attrs: { href: "https://example.org/workshop" } }] }] },
      { type: "image", attrs: { assetId: "original-media", alt: "Workshop" } },
    ] });
    expect(document).toEqual(original);
  });

  it.each(["DRAFT", "IN_REVIEW", "ARCHIVED", "RECEIVED", "ACCEPTED"])(
    "ne traduit pas le statut %s, même avec une date passée", async (status) => {
      await expect(translatePublishedContent({ ...source, status }, "en", { title: "Récit privé" }))
        .resolves.toMatchObject({ state: "original" });
      expect(transport).not.toHaveBeenCalled();
    },
  );

  it.each([429, 500, 503])("revient à l’original après HTTP %s sans mettre l’échec en cache", async (status) => {
    transport.mockResolvedValueOnce(new Response(null, { status }));
    const fields = { title: "Atelier de couture à Goma" };
    await expect(translatePublishedContent(source, "en", fields))
      .resolves.toMatchObject({ state: "fallback", language: "fr", fields });
    await expect(translatePublishedContent(source, "en", fields))
      .resolves.toMatchObject({ state: "translated", language: "en" });
    expect(transport).toHaveBeenCalledTimes(2);
  });

  it("garde tout le document original si un segment échoue", async () => {
    transport.mockImplementationOnce(async () => response("Translated title"))
      .mockRejectedValueOnce(new Error("Network unavailable"));
    const fields = { title: "Atelier de couture", excerpt: "Un récit à Goma" };
    const document = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Des couturières partagent leur atelier." }] }] };
    await expect(translatePublishedContent(source, "en", fields, document))
      .resolves.toEqual({ state: "fallback", language: "fr", fields, document });
  });

  it.each([
    ["NALETA_TRANSLATION_ENABLED", "false"],
    ["NALETA_TRANSLATOR_CF_ACCOUNT_ID", ""],
    ["NALETA_TRANSLATOR_CF_API_TOKEN", ""],
    ["VERCEL_ENV", "production"],
  ])("n’appelle pas Cloudflare avec %s=%s", async (name, value) => {
    vi.stubEnv(name, value);
    await expect(translatePublishedContent(source, "en", { title: "Atelier de couture" }))
      .resolves.toMatchObject({ state: "fallback" });
    expect(transport).not.toHaveBeenCalled();
  });
});
