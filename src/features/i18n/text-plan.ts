export type EditorialFields = Record<string, string | null | undefined>;
// Liste fermée : les champs de coordonnées, identités et métadonnées restent locaux.
const editorialFieldNames = new Set(["title", "excerpt", "profession", "bioExcerpt", "transcript"]);

type JsonNode = { type?: unknown; text?: unknown; content?: unknown[]; marks?: unknown[] };

function isNode(value: unknown): value is JsonNode { return !!value && typeof value === "object" && !Array.isArray(value); }

// Ne pas envoyer les segments qui ressemblent à des coordonnées ou à des liens.
function translatable(text: string): boolean {
  return /\p{L}/u.test(text)
    && !/(?:https?:\/\/|www\.|mailto:|tel:|[\w.+-]+@[\w.-]+\.\w{2,}|\+?\d[\d ().-]{7,}\d)/iu.test(text);
}

export function planTranslation<T extends EditorialFields>(fields: T, document?: unknown) {
  const sources: string[] = [];
  const positions = new Map<string, number>();
  const register = (value: string | null | undefined): void => {
    if (value && translatable(value) && !positions.has(value)) {
      positions.set(value, sources.length);
      sources.push(value);
    }
  };
  for (const [key, field] of Object.entries(fields)) {
    if (editorialFieldNames.has(key)) register(field);
  }
  function walk(node: unknown, replace?: (value: string) => string): unknown {
    if (!isNode(node) || node.type === "codeBlock") return node;
    if (node.type === "text" && typeof node.text === "string") {
      if (replace) return { ...node, text: replace(node.text) };
      register(node.text);
    }
    if (Array.isArray(node.content)) return { ...node, content: node.content.map((child) => walk(child, replace)) };
    return node;
  }
  walk(document);

  return {
    sources,
    apply(translated: readonly string[]): { fields: T; document?: unknown } {
      if (translated.length !== sources.length || translated.some((value) => typeof value !== "string" || !value.trim())) {
        throw new Error("Invalid translation response");
      }
      const replace = (value: string): string => {
        const i = positions.get(value);
        return i === undefined ? value : translated[i];
      };
      const output = { ...fields };
      for (const key of Object.keys(output) as (keyof T)[]) {
        const value = output[key];
        if (editorialFieldNames.has(String(key)) && typeof value === "string") {
          Object.assign(output, { [key]: replace(value) });
        }
      }
      return { fields: output, document: walk(document, replace) };
    },
  };
}
