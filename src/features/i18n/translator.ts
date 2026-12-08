import { createHash } from "node:crypto";
import { unstable_cache } from "next/cache";
import { languageOrDefault, type Language } from "./language";
import { planTranslation, type EditorialFields } from "./text-plan";

interface PublicSource { status: string; publishedAt: Date | null; sourceLanguage: string }
type State = "original" | "translated" | "fallback";
type Translation<T> = { language: Language; state: State; fields: T; document?: unknown };

export async function translateWithAzure(
  texts: readonly string[], from: Language, to: Language, key: string, region?: string,
  request: typeof fetch = fetch,
): Promise<string[]> {
  if (from === to || !texts.length) return [...texts];
  // Borne le coût et la durée, indépendamment de l’utilisateur ou de la page.
  if (texts.length > 500 || texts.some((text) => text.length > 45_000)
    || texts.reduce((n, source) => n + source.length, 0) > 45_000) throw new Error("Translation budget exceeded");
  const query = new URLSearchParams({ "api-version": "3.0", from, to, textType: "plain" });
  const response = await request("https://api.cognitive.microsofttranslator.com/translate?" + query.toString(), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Ocp-Apim-Subscription-Key": key,
      ...(region ? { "Ocp-Apim-Subscription-Region": region } : {}),
    },
    body: JSON.stringify(texts.map((Text) => ({ Text }))),
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error("Translation unavailable");
  const json: unknown = await response.json();
  if (!Array.isArray(json) || json.length !== texts.length) throw new Error("Invalid translation response");
  return json.map((entry) => {
    const result = entry?.translations?.[0];
    if (result?.to !== to || typeof result?.text !== "string" || !result.text.trim()) throw new Error("Invalid translation response");
    return result.text;
  });
}

export async function translatePublishedContent<T extends EditorialFields>(
  source: PublicSource, target: Language, fields: T, document?: unknown,
): Promise<Translation<T>> {
  const language = languageOrDefault(source.sourceLanguage);
  const original = { language, state: "original" as const, fields, document };
  if (language === target || source.status !== "PUBLISHED" || !source.publishedAt || source.publishedAt > new Date()) return original;
  const key = process.env.NALETA_TRANSLATOR_KEY;
  if (process.env.NALETA_TRANSLATION_ENABLED !== "true" || !key || process.env.APP_ENV === "test") return { ...original, state: "fallback" };
  const plan = planTranslation(fields, document);
  if (!plan.sources.length) return original;
  const hash = createHash("sha256").update(JSON.stringify(plan.sources)).digest("hex");
  try {
    const read = unstable_cache(
      () => translateWithAzure(plan.sources, language, target, key, process.env.NALETA_TRANSLATOR_REGION),
      ["naleta-published-translation-v1", language, target, hash],
      { revalidate: 60 * 60 * 24 * 30 },
    );
    return { language: target, state: "translated", ...plan.apply(await read()) };
  } catch {
    // Ne jamais journaliser les extraits ou des erreurs du fournisseur.
    return { ...original, state: "fallback" };
  }
}
