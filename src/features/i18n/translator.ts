import { createHash } from "node:crypto";
import { unstable_cache } from "next/cache";
import { languageOrDefault, type Language } from "./language";
import { planTranslation, type EditorialFields } from "./text-plan";

interface PublicSource { status: string; publishedAt: Date | null; sourceLanguage: string }
type State = "original" | "translated" | "fallback";
type Translation<T> = { language: Language; state: State; fields: T; document?: unknown };

const MAX_SEGMENT = 600;
const MAX_REQUESTS = 120;
const MAX_PARALLEL = 6;

function splitText(text: string): Array<{ text: string; separator: string }> {
  const parts: Array<{ text: string; separator: string }> = [];
  while (text.length > MAX_SEGMENT) {
    const window = text.slice(0, MAX_SEGMENT + 1);
    const cuts = [...window.matchAll(/\s+/gu)].filter((match) => match.index > 0);
    const cut = cuts.filter((match) => /[.!?…]/u.test(text[match.index - 1] ?? "")).at(-1) ?? cuts.at(-1);
    if (!cut) throw new Error("Unbreakable translation segment");
    const separator = text.slice(cut.index).match(/^\s+/u)?.[0] ?? "";
    parts.push({ text: text.slice(0, cut.index), separator });
    text = text.slice(cut.index + separator.length);
  }
  if (text) parts.push({ text, separator: "" });
  return parts;
}

export async function translateWithCloudflare(
  texts: readonly string[], from: Language, to: Language, accountId: string, token: string,
  request: typeof fetch = fetch,
): Promise<string[]> {
  if (from === to || !texts.length) return [...texts];
  if (!/^[0-9a-f]{32}$/iu.test(accountId) || !token.trim()) throw new Error("Invalid translation configuration");
  if (texts.length > MAX_REQUESTS || texts.reduce((n, source) => n + source.length, 0) > 45_000) {
    throw new Error("Translation budget exceeded");
  }
  const groups = texts.map((source) => ({
    prefix: source.match(/^\s+/u)?.[0] ?? "",
    suffix: source.trim() ? (source.match(/\s+$/u)?.[0] ?? "") : "",
    parts: splitText(source.trim()),
  }));
  const tasks = groups.flatMap((group) => group.parts);
  if (tasks.length > MAX_REQUESTS) throw new Error("Translation budget exceeded");

  const url = "https://api.cloudflare.com/client/v4/accounts/" + accountId + "/ai/run/@cf/meta/m2m100-1.2b";
  const stop = new AbortController();
  const signal = AbortSignal.any([stop.signal, AbortSignal.timeout(8000)]);
  let cursor = 0;
  async function consume() {
    while (cursor < tasks.length) {
      signal.throwIfAborted();
      const part = tasks[cursor++];
      if (!/\p{L}/u.test(part.text)) continue;
      const response = await request(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ text: part.text, source_lang: from, target_lang: to }),
        cache: "no-store",
        redirect: "error",
        signal,
      });
      if (!response.ok) throw new Error("Translation unavailable");
      const json = await response.json() as { success?: unknown; result?: { translated_text?: unknown } } | null;
      const result = json?.result?.translated_text;
      if (json?.success !== true || typeof result !== "string" || !result.trim() || /^ERROR:/iu.test(result.trim())) {
        throw new Error("Invalid translation response");
      }
      part.text = result.trim();
    }
  }
  try {
    await Promise.all(Array.from({ length: Math.min(MAX_PARALLEL, tasks.length) }, consume));
  } catch (error) {
    stop.abort();
    throw error;
  }
  return groups.map((g) => g.prefix + g.parts.map((p) => p.text + p.separator).join("") + g.suffix);
}

export async function translatePublishedContent<T extends EditorialFields>(
  source: PublicSource, target: Language, fields: T, document?: unknown,
): Promise<Translation<T>> {
  const language = languageOrDefault(source.sourceLanguage);
  const original = { language, state: "original" as const, fields, document };
  if (language === target || source.status !== "PUBLISHED" || !source.publishedAt || source.publishedAt > new Date()) return original;
  const accountId = process.env.NALETA_TRANSLATOR_CF_ACCOUNT_ID;
  const token = process.env.NALETA_TRANSLATOR_CF_API_TOKEN;
  if (process.env.APP_ENV !== "staging" || process.env.VERCEL_ENV === "production"
    || process.env.NALETA_TRANSLATION_ENABLED !== "true" || !accountId || !token) {
    return { ...original, state: "fallback" };
  }
  const plan = planTranslation(fields, document);
  if (!plan.sources.length) return original;
  const hash = createHash("sha256").update(JSON.stringify(plan.sources)).digest("hex");
  try {
    const read = unstable_cache(
      () => translateWithCloudflare(plan.sources, language, target, accountId, token),
      ["naleta-published-cf-m2m100-v1", language, target, hash],
      { revalidate: 60 * 60 * 24 * 30 },
    );
    return { language: target, state: "translated", ...plan.apply(await read()) };
  } catch {
    // Ne jamais journaliser les extraits ou des erreurs du fournisseur.
    return { ...original, state: "fallback" };
  }
}
